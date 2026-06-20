/**
 * EPR Solution — Netlify Function: contact.js
 * Handles POST /api/contact form submissions.
 * Replaces the Render.com Express backend entirely.
 *
 * Env vars needed in Netlify Dashboard → Site Settings → Environment Variables:
 *   MONGODB_URI         — MongoDB Atlas connection string
 *   ADMIN_EMAIL         — Email address to receive notifications
 *   GMAIL_USER          — Gmail address used to send notifications
 *   GMAIL_APP_PASSWORD  — Gmail App Password (16-char, not your real password)
 */

const mongoose   = require('mongoose');
const nodemailer = require('nodemailer');

// ─────────────────────────────────────────────
// MONGODB — reuse connection across warm invocations
// ─────────────────────────────────────────────
let isConnected = false;

async function connectDB() {
  if (isConnected && mongoose.connection.readyState === 1) return;

  await mongoose.connect(process.env.MONGODB_URI, {
    serverSelectionTimeoutMS: 8000,
    family: 4,
  });
  isConnected = true;
}

// ─────────────────────────────────────────────
// CONTACT SCHEMA (inline — no separate model file needed)
// ─────────────────────────────────────────────
const contactSchema = new mongoose.Schema({
  name:         { type: String, required: true, trim: true, maxlength: 120 },
  company:      { type: String, trim: true, default: '', maxlength: 200 },
  phone:        { type: String, required: true, trim: true, maxlength: 20 },
  email:        { type: String, required: true, trim: true, lowercase: true, maxlength: 200 },
  city:         { type: String, trim: true, default: '', maxlength: 100 },
  epr_category: { type: String, trim: true, default: '',
                  enum: ['', 'Plastic Waste', 'E-Waste', 'Battery', 'Tyre', 'All Categories'] },
  message:      { type: String, trim: true, default: '', maxlength: 2000 },
  source:       { type: String, default: 'website' },
  isRead:       { type: Boolean, default: false },
}, { timestamps: true });

// Avoid OverwriteModelError on warm Lambda re-use
const Contact = mongoose.models.Contact || mongoose.model('Contact', contactSchema);

// ─────────────────────────────────────────────
// HTML EMAIL TEMPLATE
// ─────────────────────────────────────────────
function escapeHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function buildEmailHTML({ name, company, phone, email, city, epr_category, message }) {
  const timestamp = new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' });
  return `<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8"/>
<style>
  body{font-family:Arial,sans-serif;background:#f4f4f4;margin:0;padding:20px}
  .container{max-width:580px;margin:0 auto;background:#fff;border-radius:10px;overflow:hidden;box-shadow:0 4px 12px rgba(0,0,0,.1)}
  .header{background:linear-gradient(135deg,#0A1F44,#1a3a6e);color:#fff;padding:24px 28px;text-align:center}
  .header h1{margin:0;font-size:20px}
  .badge{display:inline-block;background:#1DB954;color:#fff;font-size:11px;font-weight:700;padding:3px 10px;border-radius:12px;margin-top:8px}
  .body{padding:28px}
  table{width:100%;border-collapse:collapse}
  td{padding:10px 12px;font-size:14px}
  tr:nth-child(odd) td{background:#F8FAFC}
  td.key{font-weight:700;color:#0A1F44;width:38%;vertical-align:top}
  td.val{color:#1A1A2E}
  .message-box{background:#F0FDF4;border-left:4px solid #1DB954;padding:12px 16px;border-radius:0 6px 6px 0;font-size:14px;color:#374151}
  .footer{background:#F8FAFC;padding:16px 28px;text-align:center;font-size:12px;color:#9CA3AF;border-top:1px solid #E5E7EB}
  .cta-btn{display:inline-block;background:#FF6B35;color:#fff;text-decoration:none;padding:10px 22px;border-radius:8px;font-weight:700;font-size:14px;margin-top:16px}
</style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>📋 New EPR Inquiry Received</h1>
      <p>A potential client has submitted the contact form</p>
      <span class="badge">ACTION REQUIRED</span>
    </div>
    <div class="body">
      <table>
        <tr><td class="key">👤 Full Name</td><td class="val">${escapeHtml(name)}</td></tr>
        <tr><td class="key">🏢 Company</td><td class="val">${escapeHtml(company || '—')}</td></tr>
        <tr><td class="key">📞 Phone</td><td class="val"><a href="tel:${escapeHtml(phone)}">${escapeHtml(phone)}</a></td></tr>
        <tr><td class="key">📧 Email</td><td class="val"><a href="mailto:${escapeHtml(email)}">${escapeHtml(email)}</a></td></tr>
        <tr><td class="key">🏙️ City</td><td class="val">${escapeHtml(city || '—')}</td></tr>
        <tr><td class="key">♻️ EPR Category</td><td class="val">${escapeHtml(epr_category || '—')}</td></tr>
        <tr><td class="key">🕐 Received At</td><td class="val">${timestamp} (IST)</td></tr>
      </table>
      ${message ? `<div style="margin-top:20px"><div style="font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.05em;color:#6B7280;margin-bottom:4px">💬 Message</div><div class="message-box">${escapeHtml(message)}</div></div>` : ''}
      <div style="text-align:center;margin-top:24px">
        <a href="https://wa.me/${(phone||'').replace(/\D/g,'')}?text=Hi%20${encodeURIComponent(name)}%2C%20thank%20you%20for%20reaching%20out%20to%20EPR%20Solution!" class="cta-btn">
          💬 Reply on WhatsApp
        </a>
      </div>
    </div>
    <div class="footer">
      This email was sent automatically by EPR Solution's contact form.<br/>
      Do NOT reply — contact the client directly using the details above.
    </div>
  </div>
</body>
</html>`.trim();
}

// ─────────────────────────────────────────────
// CORS HEADERS
// ─────────────────────────────────────────────
const headers = {
  'Access-Control-Allow-Origin':  'https://eprsolution.netlify.app',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Content-Type':                 'application/json',
};

// ─────────────────────────────────────────────
// MAIN HANDLER
// ─────────────────────────────────────────────
exports.handler = async (event) => {
  // Handle CORS preflight
  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 204, headers, body: '' };
  }

  // Only allow POST
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, headers, body: JSON.stringify({ success: false, message: 'Method not allowed' }) };
  }

  try {
    // ── Parse body ──
    let body;
    try {
      body = JSON.parse(event.body || '{}');
    } catch {
      return { statusCode: 400, headers, body: JSON.stringify({ success: false, message: 'Invalid JSON body' }) };
    }

    const { name, company, phone, email, city, epr_category, message } = body;

    // ── Validate ──
    const errors = [];
    if (!name  || !String(name).trim())  errors.push('Name is required.');
    if (!phone || !String(phone).trim()) errors.push('Phone number is required.');
    if (!email || !String(email).trim()) errors.push('Email address is required.');

    const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (email && !emailRe.test(String(email).trim())) errors.push('Email format is invalid.');

    if (errors.length > 0) {
      return { statusCode: 400, headers, body: JSON.stringify({ success: false, message: errors.join(' ') }) };
    }

    // ── Save to MongoDB ──
    let contactId = 'fn-' + Date.now();
    try {
      await connectDB();
      const contact = new Contact({
        name:         String(name).trim(),
        company:      String(company || '').trim(),
        phone:        String(phone).trim(),
        email:        String(email).trim().toLowerCase(),
        city:         String(city || '').trim(),
        epr_category: epr_category || '',
        message:      String(message || '').trim(),
        source:       'website',
      });
      await contact.save();
      contactId = contact._id;
      console.log(`✅ Saved: ${contact.name} <${contact.email}>`);
    } catch (dbErr) {
      console.error('⚠️ MongoDB save failed:', dbErr.message);
      // Don't fail the request — still send email
    }

    // ── Send admin email ──
    const adminEmail = process.env.ADMIN_EMAIL;
    const gmailUser  = process.env.GMAIL_USER;
    const gmailPass  = process.env.GMAIL_APP_PASSWORD;

    if (!adminEmail || !gmailUser || !gmailPass) {
      console.error('⚠️ Email notification skipped: Missing one or more environment variables (ADMIN_EMAIL, GMAIL_USER, GMAIL_APP_PASSWORD).');
    } else {
      console.log(`Attempting to send email to ${adminEmail} using Gmail account ${gmailUser}...`);
      try {
        const transporter = nodemailer.createTransport({
          service: 'gmail',
          auth: { user: gmailUser, pass: gmailPass },
        });
        const info = await transporter.sendMail({
          from:    `"EPR Solution Alert" <${gmailUser}>`,
          to:      adminEmail,
          subject: `🔔 New EPR Inquiry from ${String(name).trim()} [${epr_category || 'General'}]`,
          html:    buildEmailHTML({ name, company, phone, email, city, epr_category, message }),
        });
        console.log(`✅ Email successfully sent to: ${adminEmail}. Message ID: ${info.messageId}`);
      } catch (mailErr) {
        console.error('❌ Email sending FAILED. Error details:', mailErr);
        // Email failure does NOT fail the request
      }
    }

    // ── Success ──
    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        success: true,
        message: 'Inquiry received! Our expert will contact you within 2 hours.',
        id: contactId,
      }),
    };

  } catch (err) {
    console.error('[contact fn] Unhandled error:', err);
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ success: false, message: 'An internal error occurred. Please try again.' }),
    };
  }
};

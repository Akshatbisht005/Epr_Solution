const express    = require('express');
const nodemailer = require('nodemailer');
const mongoose   = require('mongoose');
const Contact    = require('../models/Contact');

const router = express.Router();

// ─────────────────────────────────────────────
// EMAIL TRANSPORTER (Gmail SMTP via App Password)
// ─────────────────────────────────────────────
/**
 * NOTE: Do NOT use your regular Gmail password here.
 * You MUST generate a Gmail App Password:
 *   1. Go to Google Account → Security → 2-Step Verification (must be ON)
 *   2. Go to App passwords → Generate for "Mail"
 *   3. Copy the 16-character password into .env as GMAIL_APP_PASSWORD
 */
const createTransporter = () => {
  return nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: process.env.GMAIL_USER,
      pass: process.env.GMAIL_APP_PASSWORD
    }
  });
};

// ─────────────────────────────────────────────
// HTML EMAIL TEMPLATE
// ─────────────────────────────────────────────
function buildEmailHTML(data) {
  const { name, company, phone, email, city, epr_category, message } = data;
  const timestamp = new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' });

  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8"/>
  <style>
    body { font-family: Arial, sans-serif; background: #f4f4f4; margin: 0; padding: 20px; }
    .container { max-width: 580px; margin: 0 auto; background: #ffffff; border-radius: 10px; overflow: hidden; box-shadow: 0 4px 12px rgba(0,0,0,0.1); }
    .header { background: linear-gradient(135deg, #0A1F44, #1a3a6e); color: white; padding: 24px 28px; text-align: center; }
    .header h1 { margin: 0; font-size: 20px; }
    .header p  { margin: 4px 0 0; font-size: 13px; color: rgba(255,255,255,0.7); }
    .badge { display: inline-block; background: #1DB954; color: white; font-size: 11px; font-weight: bold; padding: 3px 10px; border-radius: 12px; margin-top: 8px; }
    .body { padding: 28px; }
    .label { font-size: 11px; font-weight: bold; text-transform: uppercase; letter-spacing: 0.05em; color: #6B7280; margin-bottom: 2px; }
    .value { font-size: 15px; color: #1A1A2E; margin-bottom: 18px; font-weight: 500; }
    table { width: 100%; border-collapse: collapse; }
    td { padding: 10px 12px; font-size: 14px; }
    tr:nth-child(odd) td  { background: #F8FAFC; }
    tr:nth-child(even) td { background: #FFFFFF; }
    td.key   { font-weight: bold; color: #0A1F44; width: 38%; vertical-align: top; }
    td.val   { color: #1A1A2E; }
    .message-box { background: #F0FDF4; border-left: 4px solid #1DB954; padding: 12px 16px; border-radius: 0 6px 6px 0; font-size: 14px; color: #374151; }
    .footer { background: #F8FAFC; padding: 16px 28px; text-align: center; font-size: 12px; color: #9CA3AF; border-top: 1px solid #E5E7EB; }
    .cta-btn { display: inline-block; background: #FF6B35; color: white; text-decoration: none; padding: 10px 22px; border-radius: 8px; font-weight: bold; font-size: 14px; margin-top: 16px; }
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
      ${message ? `
      <div style="margin-top:20px;">
        <div class="label">💬 Message</div>
        <div class="message-box">${escapeHtml(message)}</div>
      </div>` : ''}
      <div style="text-align:center;margin-top:24px;">
        <a href="https://wa.me/${(phone || '').replace(/\D/g, '')}?text=Hi%20${encodeURIComponent(name)}%2C%20thank%20you%20for%20reaching%20out%20to%20EPR%20Solution!" class="cta-btn">
          💬 Reply on WhatsApp
        </a>
      </div>
    </div>
    <div class="footer">
      This email was sent automatically by EPR Solution's contact form system.<br/>
      Do NOT reply to this email. Contact the client directly using the details above.
    </div>
  </div>
</body>
</html>
  `.trim();
}

/** Simple HTML escape to prevent injection in email body */
function escapeHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}


// ─────────────────────────────────────────────
// POST /api/contact
// ─────────────────────────────────────────────
router.post('/', async (req, res) => {
  try {
    const {
      name, company, phone, email, city, epr_category, message
    } = req.body;

    // ── Step 1: Server-side validation ──
    const errors = [];
    if (!name  || !name.trim())  errors.push('Name is required.');
    if (!phone || !phone.trim()) errors.push('Phone number is required.');
    if (!email || !email.trim()) errors.push('Email address is required.');

    // Email format check
    const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (email && !emailRe.test(email.trim())) errors.push('Email address format is invalid.');

    if (errors.length > 0) {
      return res.status(400).json({
        success: false,
        message: errors.join(' ')
      });
    }

    // ── Step 2: Save to MongoDB (with fallback for testing/disconnected mode) ──
    const contact = new Contact({
      name:         name.trim(),
      company:      (company || '').trim(),
      phone:        phone.trim(),
      email:        email.trim().toLowerCase(),
      city:         (city || '').trim(),
      epr_category: epr_category || '',
      message:      (message || '').trim(),
      source:       'website'
    });

    let contactId = 'mock-id-' + Date.now();
    if (mongoose.connection.readyState === 1) {
      await contact.save();
      contactId = contact._id;
      console.log(`✅ New inquiry saved to MongoDB: ${contact.name} <${contact.email}> [${contact.epr_category || 'N/A'}]`);
    } else {
      console.log(`⚠️ MongoDB disconnected. Simulated saving inquiry for testing: ${contact.name} <${contact.email}> [${contact.epr_category || 'N/A'}]`);
    }

    // ── Step 3: Send admin email notification ──
    const adminEmail = process.env.ADMIN_EMAIL;
    const gmailUser  = process.env.GMAIL_USER;
    const gmailPass  = process.env.GMAIL_APP_PASSWORD;

    if (adminEmail && gmailUser && gmailPass) {
      try {
        const transporter = createTransporter();

        await transporter.sendMail({
          from:    `"EPR Solution Alert" <${gmailUser}>`,
          to:      adminEmail,
          subject: `🔔 New EPR Inquiry from ${name.trim()} [${epr_category || 'General'}]`,
          html:    buildEmailHTML({ name, company, phone, email, city, epr_category, message })
        });

        console.log(`📧 Admin notification sent to: ${adminEmail}`);
      } catch (mailErr) {
        // Email failure should NOT fail the entire request
        console.error('⚠️ Email notification failed:', mailErr.message);
      }
    } else {
      console.warn('⚠️ Email credentials not configured in .env — skipping email notification.');
    }

    // ── Step 4: Return success ──
    return res.status(200).json({
      success: true,
      message: 'Inquiry received! Our expert will contact you within 2 hours.',
      id: contactId
    });

  } catch (err) {
    console.error('[POST /api/contact] Error:', err);

    // Mongoose validation error
    if (err.name === 'ValidationError') {
      const msgs = Object.values(err.errors).map(e => e.message).join(' ');
      return res.status(400).json({ success: false, message: msgs });
    }

    return res.status(500).json({
      success: false,
      message: 'An internal error occurred. Please try again or contact us directly.'
    });
  }
});

module.exports = router;

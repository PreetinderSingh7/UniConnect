const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
  host: process.env.EMAIL_HOST,
  port: process.env.EMAIL_PORT,
  secure: false,
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

const sendOTPEmail = async (to, otp, name) => {
  const mailOptions = {
    from: `"UniPlatform" <${process.env.EMAIL_USER}>`,
    to,
    subject: 'Your OTP Verification Code',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 500px; margin: 0 auto; background: #0d0d2b; color: #fff; padding: 30px; border-radius: 12px;">
        <h2 style="color: #7c3aed; text-align: center;">UniPlatform</h2>
        <p>Hello <strong>${name}</strong>,</p>
        <p>Your OTP verification code is:</p>
        <div style="background: #1a1a3e; padding: 20px; border-radius: 8px; text-align: center; font-size: 36px; font-weight: bold; letter-spacing: 8px; color: #06b6d4; margin: 20px 0;">
          ${otp}
        </div>
        <p style="color: #94a3b8;">This OTP expires in <strong>10 minutes</strong>. Do not share it with anyone.</p>
      </div>
    `,
  };
  await transporter.sendMail(mailOptions);
};

const sendAttendanceAlert = async (to, studentName, subject, percentage) => {
  const mailOptions = {
    from: `"UniPlatform" <${process.env.EMAIL_USER}>`,
    to,
    subject: '⚠️ Low Attendance Alert',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 500px; margin: 0 auto; background: #0d0d2b; color: #fff; padding: 30px; border-radius: 12px;">
        <h2 style="color: #ef4444; text-align: center;">⚠️ Attendance Alert</h2>
        <p>This is to notify you that <strong>${studentName}</strong>'s attendance in <strong>${subject}</strong> has dropped below 75%.</p>
        <div style="background: #1a1a3e; padding: 15px; border-radius: 8px; text-align: center; font-size: 28px; color: #ef4444; margin: 20px 0;">
          ${percentage.toFixed(1)}%
        </div>
        <p style="color: #94a3b8;">Please take necessary action to improve attendance.</p>
      </div>
    `,
  };
  await transporter.sendMail(mailOptions);
};

module.exports = { sendOTPEmail, sendAttendanceAlert };
import nodemailer from 'nodemailer';

// Create a reusable transporter using ethereal email for testing
export const sendVerificationEmail = async (email: string, token: string) => {
  // Generate test SMTP service account from ethereal.email
  // Only needed if you don't have a real mail account for testing
  let testAccount = await nodemailer.createTestAccount();

  // create reusable transporter object using the default SMTP transport
  let transporter = nodemailer.createTransport({
    host: "smtp.ethereal.email",
    port: 587,
    secure: false, // true for 465, false for other ports
    auth: {
      user: testAccount.user, // generated ethereal user
      pass: testAccount.pass, // generated ethereal password
    },
  });

  const verificationLink = `http://localhost:8000/api/auth/verify-email?token=${token}`;

  // send mail with defined transport object
  let info = await transporter.sendMail({
    from: '"Authentication System" <noreply@auth.local>', // sender address
    to: email, // list of receivers
    subject: "Verify Your Email", // Subject line
    text: `Your verification code is: ${token}`, // plain text body
    html: `<p>Your verification code is:</p><h2>${token}</h2>`, // html body
  });

  console.log("Message sent: %s", info.messageId);
  // Preview only available when sending through an Ethereal account
  console.log("Preview URL: %s", nodemailer.getTestMessageUrl(info));
};

export const sendPasswordResetEmail = async (email: string, token: string) => {
  let testAccount = await nodemailer.createTestAccount();

  let transporter = nodemailer.createTransport({
    host: "smtp.ethereal.email",
    port: 587,
    secure: false,
    auth: {
      user: testAccount.user,
      pass: testAccount.pass,
    },
  });

  let info = await transporter.sendMail({
    from: '"Authentication System" <noreply@auth.local>',
    to: email,
    subject: "Reset Your Password",
    text: `Your password reset code is: ${token}`,
    html: `<p>Your password reset code is:</p><h2>${token}</h2>`,
  });

  console.log("Password reset message sent: %s", info.messageId);
  console.log("Password reset Preview URL: %s", nodemailer.getTestMessageUrl(info));
};

export const sendAccountNotFoundEmail = async (email: string) => {
  let testAccount = await nodemailer.createTestAccount();

  let transporter = nodemailer.createTransport({
    host: "smtp.ethereal.email",
    port: 587,
    secure: false,
    auth: {
      user: testAccount.user,
      pass: testAccount.pass,
    },
  });

  const messageText = `Hi there, someone (hopefully you) requested a password reset for this email address. However, no account exists on our platform under this email. If you'd like to create an account, click here. Otherwise, you can safely ignore this email.`;
  const messageHtml = `<p>Hi there,</p>
<p>Someone (hopefully you) requested a password reset for this email address. However, no account exists on our platform under this email.</p>
<p>If you'd like to create an account, <a href="http://localhost:5173/register">click here</a>. Otherwise, you can safely ignore this email.</p>`;

  let info = await transporter.sendMail({
    from: '"Authentication System" <noreply@auth.local>',
    to: email,
    subject: "Password Reset Request",
    text: messageText,
    html: messageHtml,
  });

  console.log("Account not found message sent: %s", info.messageId);
  console.log("Account not found Preview URL: %s", nodemailer.getTestMessageUrl(info));
};

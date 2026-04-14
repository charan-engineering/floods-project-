const express = require('express');
const router = express.Router();
const twilio = require('twilio');

router.post('/', async (req, res) => {
  const { to, message } = req.body;

  if (!process.env.TWILIO_ACCOUNT_SID || !process.env.TWILIO_AUTH_TOKEN || !process.env.TWILIO_PHONE_NUMBER) {
    return res.status(500).json({ error: 'Twilio credentials are not configured in the server environment variables (.env).' });
  }

  try {
    const client = twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN);
    
    const sms = await client.messages.create({
      body: message,
      from: process.env.TWILIO_PHONE_NUMBER,
      to: to // Must be a verified number if using a Twilio trial
    });

    console.log(`[SMS SUCCESS] Message dispatched to ${to}. SID: ${sms.sid}`);
    res.status(200).json({ success: true, sid: sms.sid });
  } catch (error) {
    console.error(`[SMS FAILED] ${error.message}`);
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;

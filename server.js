/*
Simple Express server to send and verify OTP codes via Twilio.
Run with `node server.js` after installing dependencies:

  npm install express cors twilio

Add env vars before starting:

  TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_FROM_NUMBER

The frontend proxies requests to /api/* to this server during development.
*/

import express from 'express'
import cors from 'cors'
import bodyParser from 'body-parser'

const app = express()
app.use(cors())
app.use(bodyParser.json())

// in-memory store of codes: { phone: { code, expires } }
const codes = {}

function generateCode() {
  return Math.floor(100000 + Math.random() * 900000).toString()
}

app.post('/api/send-otp', async (req, res) => {
  const { phone } = req.body || {}
  if (!phone || !/^\d{10,15}$/.test(phone)) {
    return res.status(400).json({ error: 'invalid phone' })
  }

  const code = generateCode()
  const expires = Date.now() + 5 * 60 * 1000 // 5 minutes
  codes[phone] = { code, expires }

  // if Twilio credentials aren't set or look like placeholders, just log the code for local development
  const sid = process.env.TWILIO_ACCOUNT_SID || ''
  if (
    !sid ||
    !process.env.TWILIO_AUTH_TOKEN ||
    !process.env.TWILIO_FROM_NUMBER ||
    sid === 'your_sid' // common placeholder
  ) {
    console.warn('Twilio not configured or using placeholder credentials, skipping SMS send. OTP:', code)
    console.log(`OTP for ${phone} = ${code}`)
    return res.json({ success: true, debug: true })
  }

  try {
    const twilio = await import('twilio')
    const client = twilio.default(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN)
    await client.messages.create({
      body: `Your verification code is ${code}`,
      from: process.env.TWILIO_FROM_NUMBER,
      to: phone,
    })
    return res.json({ success: true })
  } catch (err) {
    console.error('twilio error', err)
    return res.status(500).json({ error: 'sms_failed', details: err.message })
  }
})

app.post('/api/verify-otp', (req, res) => {
  const { phone, code } = req.body || {}
  if (!phone || !code) return res.status(400).json({ success: false })

  const entry = codes[phone]
  if (!entry) return res.json({ success: false })
  if (Date.now() > entry.expires) {
    delete codes[phone]
    return res.json({ success: false, expired: true })
  }
  if (entry.code !== String(code)) return res.json({ success: false })

  delete codes[phone]
  return res.json({ success: true })
})

const port = process.env.PORT || 4000
app.listen(port, () => {
  console.log(`OTP server listening on http://localhost:${port}`)
})

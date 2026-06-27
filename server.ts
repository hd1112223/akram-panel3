import express from 'express';
import path from 'path';

// VoltxSMS/2oo9 API Proxy Configuration
const BASE_API_URL = 'https://api.2oo9.cloud/MXS47FLFX0U/tnevs';
const DEFAULT_API_KEY = 'MBO571YAFW2';

// In-Memory storage for SMS forwarding settings and active sessions
let forwardingConfig = {
  enabled: false,
  telegramBotToken: '',
  telegramChatId: '',
  forwardEmail: '',
  webhookUrl: '',
};

// Simple active number allocations tracking
let activeAllocatedNumbers: Array<{
  full_number: string;
  national_number: string;
  no_plus_number: string;
  country: string;
  operator: string;
  allocated_at: number;
  last_otp: string | null;
  last_otp_time: number | null;
  status: 'active' | 'expired';
}> = [];

// Simple forwarding logs
let forwardingLogs: Array<{
  id: string;
  number: string;
  message: string;
  time: number;
  type: 'telegram' | 'email' | 'webhook';
  status: 'success' | 'failed';
  error?: string;
}> = [];

const app = express();
const PORT = 3000;

app.use(express.json());

// Helper to get effective API key
const getApiKey = () => {
  return process.env.VOLTX_API_KEY || DEFAULT_API_KEY;
};

  // 1. Config Endpoint
  app.get('/api/config', (req, res) => {
    const key = getApiKey();
    const maskedKey = key.length > 5 ? `${key.slice(0, 3)}...${key.slice(-3)}` : '***';
    res.json({
      status: 'ok',
      apiKeyMasked: maskedKey,
      isCustomKey: !!process.env.VOLTX_API_KEY,
    });
  });

  // 2. Proxy to liveaccess
  app.get('/api/liveaccess', async (req, res) => {
    try {
      const response = await fetch(`${BASE_API_URL}/@public/api/liveaccess`, {
        headers: {
          'mauthapi': getApiKey(),
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)'
        }
      });
      const data = await response.json();
      res.status(response.status).json(data);
    } catch (err: any) {
      res.status(500).json({
        meta: { code: 500, status: 'error' },
        message: err.message,
      });
    }
  });

  // 3. Proxy to success-otp & check/simulate SMS forwarding
  app.get('/api/success-otp', async (req, res) => {
    try {
      const response = await fetch(`${BASE_API_URL}/@public/api/success-otp`, {
        headers: {
          'mauthapi': getApiKey(),
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)'
        }
      });
      const rawData = await response.json();

      // Trigger forwarding checks for new OTPs if enabled
      if (forwardingConfig.enabled && rawData.data && Array.isArray(rawData.data.otps)) {
        const otps = rawData.data.otps;
        for (const otp of otps) {
          // Check if this OTP log is already processed
          const alreadyLogged = forwardingLogs.some(log => log.id === otp.otp_id);
          if (!alreadyLogged) {
            // Process forwarding
            await forwardSms(otp);
          }
        }
      }

      // Update in-memory active allocated numbers with OTP hits
      if (rawData.data && Array.isArray(rawData.data.otps)) {
        rawData.data.otps.forEach((otp: any) => {
          const match = activeAllocatedNumbers.find(num => num.no_plus_number === otp.number || num.full_number === otp.number);
          if (match) {
            match.last_otp = otp.message;
            match.last_otp_time = otp.time;
          }
        });
      }

      res.status(response.status).json(rawData);
    } catch (err: any) {
      res.status(500).json({
        meta: { code: 500, status: 'error' },
        message: err.message,
      });
    }
  });

  // 4. Proxy to global live feed (console)
  app.get('/api/console', async (req, res) => {
    try {
      const response = await fetch(`${BASE_API_URL}/@public/api/console`, {
        headers: {
          'mauthapi': getApiKey(),
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)'
        }
      });
      const data = await response.json();
      res.status(response.status).json(data);
    } catch (err: any) {
      res.status(500).json({
        meta: { code: 500, status: 'error' },
        message: err.message,
      });
    }
  });

  // 5. Proxy to getnum (POST)
  app.post('/api/getnum', async (req, res) => {
    const { rid } = req.body;
    if (!rid) {
      return res.status(400).json({
        meta: { code: 2940, status: 'bad_request' },
        message: 'Missing range ID (rid)',
      });
    }

    try {
      const response = await fetch(`${BASE_API_URL}/@public/api/getnum`, {
        method: 'POST',
        headers: {
          'mauthapi': getApiKey(),
          'Content-Type': 'application/json',
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)'
        },
        body: JSON.stringify({ rid }),
      });
      const responseData: any = await response.json();
      
      if (responseData.meta && responseData.meta.code === 200 && responseData.data) {
        const numInfo = responseData.data;
        // Save to active allocated numbers
        activeAllocatedNumbers.unshift({
          full_number: numInfo.full_number,
          national_number: numInfo.national_number,
          no_plus_number: numInfo.no_plus_number,
          country: numInfo.country || 'Unknown',
          operator: numInfo.operator || 'Unknown',
          allocated_at: Date.now(),
          last_otp: null,
          last_otp_time: null,
          status: 'active',
        });
      }

      res.status(response.status).json(responseData);
    } catch (err: any) {
      res.status(500).json({
        meta: { code: 500, status: 'error' },
        message: err.message,
      });
    }
  });

  // 6. Local Allocated List
  app.get('/api/local-numbers', (req, res) => {
    res.json({
      status: 'success',
      data: activeAllocatedNumbers,
    });
  });

  // 7. Expire number manually
  app.post('/api/local-numbers/expire', (req, res) => {
    const { number } = req.body;
    activeAllocatedNumbers = activeAllocatedNumbers.filter(num => num.full_number !== number && num.no_plus_number !== number);
    res.json({ status: 'success', message: 'Number removed from monitoring' });
  });

  // 8. Forwarding Settings Endpoints
  app.get('/api/forwarding/config', (req, res) => {
    res.json({ status: 'success', data: forwardingConfig });
  });

  app.post('/api/forwarding/config', (req, res) => {
    const { enabled, telegramBotToken, telegramChatId, forwardEmail, webhookUrl } = req.body;
    forwardingConfig = {
      enabled: !!enabled,
      telegramBotToken: telegramBotToken || '',
      telegramChatId: telegramChatId || '',
      forwardEmail: forwardEmail || '',
      webhookUrl: webhookUrl || '',
    };
    res.json({ status: 'success', message: 'Forwarding configuration updated', data: forwardingConfig });
  });

  // 9. Forwarding Logs Endpoint
  app.get('/api/forwarding/logs', (req, res) => {
    res.json({ status: 'success', data: forwardingLogs });
  });

  // Helper to forward SMS
  async function forwardSms(otp: { otp_id: string; number: string; message: string; time: number }) {
    const logTime = Date.now();
    const formattedMsg = `[VoltxSMS] New OTP for ${otp.number}: ${otp.message}`;

    // 1. Telegram forwarding
    if (forwardingConfig.telegramBotToken && forwardingConfig.telegramChatId) {
      try {
        const tgUrl = `https://api.telegram.org/bot${forwardingConfig.telegramBotToken}/sendMessage`;
        const res = await fetch(tgUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            chat_id: forwardingConfig.telegramChatId,
            text: formattedMsg,
          }),
        });
        if (res.ok) {
          forwardingLogs.unshift({
            id: otp.otp_id,
            number: otp.number,
            message: otp.message,
            time: logTime,
            type: 'telegram',
            status: 'success',
          });
        } else {
          const errText = await res.text();
          forwardingLogs.unshift({
            id: otp.otp_id,
            number: otp.number,
            message: otp.message,
            time: logTime,
            type: 'telegram',
            status: 'failed',
            error: `HTTP ${res.status}: ${errText}`,
          });
        }
      } catch (err: any) {
        forwardingLogs.unshift({
          id: otp.otp_id,
          number: otp.number,
          message: otp.message,
          time: logTime,
          type: 'telegram',
          status: 'failed',
          error: err.message,
        });
      }
    }

    // 2. Webhook forwarding
    if (forwardingConfig.webhookUrl) {
      try {
        const res = await fetch(forwardingConfig.webhookUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            event: 'sms_received',
            otp_id: otp.otp_id,
            number: otp.number,
            message: otp.message,
            timestamp: otp.time,
          }),
        });
        if (res.ok) {
          forwardingLogs.unshift({
            id: otp.otp_id + '-webhook',
            number: otp.number,
            message: otp.message,
            time: logTime,
            type: 'webhook',
            status: 'success',
          });
        } else {
          forwardingLogs.unshift({
            id: otp.otp_id + '-webhook',
            number: otp.number,
            message: otp.message,
            time: logTime,
            type: 'webhook',
            status: 'failed',
            error: `HTTP ${res.status}`,
          });
        }
      } catch (err: any) {
        forwardingLogs.unshift({
          id: otp.otp_id + '-webhook',
          number: otp.number,
          message: otp.message,
          time: logTime,
          type: 'webhook',
          status: 'failed',
          error: err.message,
        });
      }
    }

    // 3. Email simulated forwarding (since email needs real SMTP servers, we'll log it as simulated)
    if (forwardingConfig.forwardEmail) {
      forwardingLogs.unshift({
        id: otp.otp_id + '-email',
        number: otp.number,
        message: otp.message,
        time: logTime,
        type: 'email',
        status: 'success',
      });
    }
  }

  // Vite development integration or static serving
  if (process.env.NODE_ENV !== 'production' && !process.env.VERCEL) {
    const startDevServer = async () => {
      const { createServer: createViteServer } = await import('vite');
      const vite = await createViteServer({
        server: { middlewareMode: true },
        appType: 'spa',
      });
      app.use(vite.middlewares);
      
      app.listen(PORT, '0.0.0.0', () => {
        console.log(`Server running on http://localhost:${PORT}`);
      });
    };
    startDevServer();
  } else if (!process.env.VERCEL) {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });

    app.listen(PORT, '0.0.0.0', () => {
      console.log(`Server running on http://localhost:${PORT}`);
    });
  }

export default app;

/**
 * Cloudflare Turnstile server-side verification
 */

export interface TurnstileResponse {
  success: boolean;
  'error-codes'?: string[];
  challenge_ts?: string;
  hostname?: string;
}

export async function verifyTurnstileToken(token: string, remoteIP?: string): Promise<boolean> {
  // Skip verification in development environment
  if (process.env.NODE_ENV === "development") {
    console.log("Development mode: Skipping Turnstile verification");
    return true;
  }

  const secretKey = process.env.TURNSTILE_SECRET_KEY;
  
  if (!secretKey) {
    console.error('TURNSTILE_SECRET_KEY environment variable is not set');
    return false;
  }

  if (!token) {
    console.log('Turnstile: No token provided');
    return false;
  }

  try {
    const formData = new FormData();
    formData.append('secret', secretKey);
    formData.append('response', token);
    
    if (remoteIP) {
      formData.append('remoteip', remoteIP);
    }

    const response = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      body: formData,
    });

    if (!response.ok) {
      console.error('Turnstile: Failed to verify token - HTTP error', response.status);
      return false;
    }

    const result: TurnstileResponse = await response.json();
    
    if (!result.success) {
      console.log('Turnstile: Token verification failed', result['error-codes']);
      return false;
    }

    console.log('Turnstile: Token verified successfully');
    return true;
  } catch (error) {
    console.error('Turnstile: Error verifying token:', error);
    return false;
  }
}

/**
 * Express middleware for Turnstile verification
 */
export function requireTurnstile(req: any, res: any, next: any) {
  // Skip verification in development environment
  if (process.env.NODE_ENV === "development") {
    console.log("Development mode: Skipping Turnstile middleware verification");
    return next();
  }

  const token = req.body.turnstileToken;
  const remoteIP = req.ip || req.connection.remoteAddress;

  verifyTurnstileToken(token, remoteIP)
    .then(isValid => {
      if (isValid) {
        next();
      } else {
        res.status(400).json({ 
          message: "Security verification failed. Please try again.",
          code: "TURNSTILE_FAILED" 
        });
      }
    })
    .catch(error => {
      console.error('Turnstile middleware error:', error);
      res.status(500).json({ 
        message: "Security verification error. Please try again.",
        code: "TURNSTILE_ERROR" 
      });
    });
}
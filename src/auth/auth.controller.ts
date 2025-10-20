import { Controller, Get, Req, Res, UseGuards } from '@nestjs/common'
import { AuthGuard } from '@nestjs/passport'
import { ApiTags, ApiOperation, ApiResponse, ApiExcludeEndpoint } from '@nestjs/swagger'
import { Request, Response } from 'express'
import { AuthService } from './auth.service'
import { Public } from './decorators/public.decorator'
import { OAuth2User } from './strategies/oauth2.strategy'

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(private authService: AuthService) {}

  @Get('login')
  @Public()
  @ApiExcludeEndpoint()
  @UseGuards(AuthGuard('oauth2'))
  @ApiOperation({
    summary: 'Initiate OAuth2 login',
    description:
      'Redirects to the configured OAuth2 provider for user authentication. ' +
      'After successful authentication, the user will be redirected to /auth/callback.',
  })
  @ApiResponse({
    status: 302,
    description: 'Redirects to OAuth2 provider',
  })
  login() {
    // This endpoint is handled by Passport OAuth2 strategy
    // It will redirect to the OAuth2 provider
  }

  @Get('callback')
  @Public()
  @ApiExcludeEndpoint()
  @UseGuards(AuthGuard('oauth2'))
  @ApiOperation({
    summary: 'OAuth2 callback endpoint',
    description:
      'Handles the OAuth2 provider callback after user authentication. ' +
      'Validates the user email against the allowlist and returns a JWT token.',
  })
  @ApiResponse({
    status: 200,
    description: 'Returns HTML page with JWT token',
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized - email not in allowlist or authentication failed',
  })
  async callback(@Req() req: Request, @Res() res: Response) {
    const user = req.user as OAuth2User

    // Generate JWT token
    const tokenResponse = await this.authService.loginWithOAuth2(user)

    // Return a simple HTML page with the token
    const html = `
<!DOCTYPE html>
<html>
<head>
  <title>Authentication Successful</title>
  <style>
    body {
      font-family: system-ui, -apple-system, sans-serif;
      max-width: 800px;
      margin: 50px auto;
      padding: 20px;
      background: #f5f5f5;
    }
    .container {
      background: white;
      padding: 30px;
      border-radius: 8px;
      box-shadow: 0 2px 4px rgba(0,0,0,0.1);
    }
    h1 { color: #2c3e50; }
    .success { color: #27ae60; }
    .token-container {
      background: #f8f9fa;
      padding: 15px;
      border-radius: 4px;
      margin: 20px 0;
      word-break: break-all;
      font-family: monospace;
      font-size: 12px;
    }
    .copy-btn {
      background: #3498db;
      color: white;
      border: none;
      padding: 10px 20px;
      border-radius: 4px;
      cursor: pointer;
      font-size: 14px;
    }
    .copy-btn:hover {
      background: #2980b9;
    }
    .info {
      margin-top: 20px;
      padding: 15px;
      background: #e8f4f8;
      border-left: 4px solid #3498db;
      border-radius: 4px;
    }
  </style>
</head>
<body>
  <div class="container">
    <h1 class="success">✓ Authentication Successful!</h1>
    <p>Welcome, <strong>${user.email}</strong></p>

    <p>Your access token:</p>
    <div class="token-container" id="token">${tokenResponse.access_token}</div>

    <button class="copy-btn" onclick="copyToken()">Copy Token</button>

    <div class="info">
      <strong>How to use this token:</strong>
      <p>Include it in the Authorization header of your API requests:</p>
      <code>Authorization: Bearer ${tokenResponse.access_token}</code>
      <p style="margin-top: 10px;">Token expires in: <strong>${tokenResponse.expires_in} seconds</strong></p>
    </div>
  </div>

  <script>
    function copyToken() {
      const token = document.getElementById('token').textContent;
      navigator.clipboard.writeText(token).then(() => {
        alert('Token copied to clipboard!');
      });
    }
  </script>
</body>
</html>
    `

    res.setHeader('Content-Type', 'text/html')
    res.send(html)
  }

  // Additional authentication endpoints can be added here (e.g., client credentials token endpoint)
}

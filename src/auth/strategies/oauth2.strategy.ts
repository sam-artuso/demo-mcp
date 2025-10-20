import { Injectable, UnauthorizedException } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { PassportStrategy } from '@nestjs/passport'
import { Strategy } from 'passport-oauth2'
import { AllowlistService } from '../allowlist.service'

export interface OAuth2User {
  email: string
  name?: string
  provider: string
}

@Injectable()
export class OAuth2Strategy extends PassportStrategy(Strategy, 'oauth2') {
  constructor(
    private configService: ConfigService,
    private allowlistService: AllowlistService,
  ) {
    const authorizationURL = configService.get<string>('OAUTH2_AUTHORIZATION_URL')
    const tokenURL = configService.get<string>('OAUTH2_TOKEN_URL')
    const clientID = configService.get<string>('OAUTH2_CLIENT_ID')
    const clientSecret = configService.get<string>('OAUTH2_CLIENT_SECRET')
    const callbackURL = configService.get<string>('OAUTH2_CALLBACK_URL')

    if (!authorizationURL || !tokenURL || !clientID || !clientSecret || !callbackURL) {
      throw new Error(
        'OAuth2 configuration is incomplete. Please check your environment variables.',
      )
    }

    super({
      authorizationURL,
      tokenURL,
      clientID,
      clientSecret,
      callbackURL,
      scope: configService.get<string>('OAUTH2_SCOPE', 'openid email profile').split(' '),
    })
  }

  async validate(
    accessToken: string,
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    _refreshToken: string,
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    _profile: unknown,
  ): Promise<OAuth2User> {
    // Fetch user info from the OAuth2 provider
    const userInfoUrl = this.configService.get<string>('OAUTH2_USER_INFO_URL')

    if (!userInfoUrl) {
      throw new UnauthorizedException('OAuth2 user info URL not configured')
    }

    try {
      /* global fetch */
      const response = await fetch(userInfoUrl, {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      })

      if (!response.ok) {
        throw new UnauthorizedException('Failed to fetch user info from OAuth2 provider')
      }

      const userInfo = (await response.json()) as Record<string, unknown>

      // Extract email from user info
      // Different providers return email in different fields
      const email =
        (typeof userInfo.email === 'string' && userInfo.email) ||
        (typeof userInfo.emailAddress === 'string' && userInfo.emailAddress) ||
        (typeof userInfo.mail === 'string' && userInfo.mail)

      if (!email || typeof email !== 'string') {
        throw new UnauthorizedException('No email found in OAuth2 user info')
      }

      // Check if email is in allowlist
      if (!this.allowlistService.isEmailAllowed(email)) {
        throw new UnauthorizedException(
          `Email ${email} is not authorized to access this application`,
        )
      }

      // Extract name from user info
      const name =
        (typeof userInfo.name === 'string' && userInfo.name) ||
        (typeof userInfo.displayName === 'string' && userInfo.displayName) ||
        (typeof userInfo.given_name === 'string' && userInfo.given_name) ||
        undefined

      // Return user object
      return {
        email,
        name,
        provider: 'oauth2',
      }
    } catch (error) {
      if (error instanceof UnauthorizedException) {
        throw error
      }
      throw new UnauthorizedException('Failed to validate OAuth2 user')
    }
  }
}

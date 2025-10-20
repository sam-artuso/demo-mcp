import { Injectable } from '@nestjs/common'
import { JwtService } from '@nestjs/jwt'
import { ConfigService } from '@nestjs/config'
import { JwtPayload } from './interfaces/jwt-payload.interface'
import { TokenResponseDto } from './dto/token-response.dto'
import { OAuth2User } from './strategies/oauth2.strategy'

@Injectable()
export class AuthService {
  constructor(
    private jwtService: JwtService,
    private configService: ConfigService,
  ) {}

  /**
   * Generate JWT token for OAuth2 authenticated user
   */
  async loginWithOAuth2(user: OAuth2User): Promise<TokenResponseDto> {
    const jwtExpiresIn = parseInt(this.configService.get<string>('JWT_EXPIRES_IN', '3600'), 10)
    const payload: JwtPayload = {
      sub: user.email,
      type: 'user',
    }

    const access_token = this.jwtService.sign(payload)

    return {
      access_token,
      token_type: 'Bearer',
      expires_in: jwtExpiresIn,
    }
  }

  // Additional authentication methods can be added here (e.g., loginWithClientCredentials)
}

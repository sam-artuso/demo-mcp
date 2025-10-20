import { Module } from '@nestjs/common'
import { JwtModule } from '@nestjs/jwt'
import { PassportModule } from '@nestjs/passport'
import { ConfigService } from '@nestjs/config'
import { AuthController } from './auth.controller'
import { AuthService } from './auth.service'
import { AllowlistService } from './allowlist.service'
import { JwtStrategy } from './strategies/jwt.strategy'
import { OAuth2Strategy } from './strategies/oauth2.strategy'

@Module({
  imports: [
    PassportModule,
    JwtModule.registerAsync({
      useFactory: async (configService: ConfigService) => {
        const secret = configService.get<string>('JWT_SECRET')
        if (!secret) {
          throw new Error('JWT_SECRET is not configured')
        }

        return {
          secret,
          signOptions: {
            expiresIn: parseInt(configService.get<string>('JWT_EXPIRES_IN', '3600'), 10),
          },
        }
      },
      inject: [ConfigService],
    }),
  ],
  controllers: [AuthController],
  providers: [
    AuthService,
    AllowlistService,
    JwtStrategy,
    OAuth2Strategy,
    // Additional strategies can be added here (e.g., ClientCredentialsStrategy)
  ],
  exports: [AuthService, AllowlistService],
})
export class AuthModule {}

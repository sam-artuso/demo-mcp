import { Injectable } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'

@Injectable()
export class AllowlistService {
  private allowedEmails: Set<string>
  private allowedClientIds: Set<string>

  constructor(private configService: ConfigService) {
    // Load allowed emails from environment (comma-separated)
    const emailsConfig = this.configService.get<string>('ALLOWED_EMAILS', '')
    this.allowedEmails = new Set(
      emailsConfig
        .split(',')
        .map((email) => email.trim().toLowerCase())
        .filter((email) => email.length > 0),
    )

    // Load allowed client IDs from environment (comma-separated)
    const clientIdsConfig = this.configService.get<string>('ALLOWED_CLIENT_IDS', '')
    this.allowedClientIds = new Set(
      clientIdsConfig
        .split(',')
        .map((id) => id.trim())
        .filter((id) => id.length > 0),
    )
  }

  /**
   * Check if an email is allowed to access the application
   */
  isEmailAllowed(email: string): boolean {
    if (this.allowedEmails.size === 0) {
      // If no allowlist configured, deny all access
      return false
    }
    return this.allowedEmails.has(email.toLowerCase())
  }

  /**
   * Check if a client ID is allowed to access the application
   */
  isClientIdAllowed(clientId: string): boolean {
    if (this.allowedClientIds.size === 0) {
      // If no allowlist configured, deny all access
      return false
    }
    return this.allowedClientIds.has(clientId)
  }

  /**
   * Get the count of allowed emails (for debugging)
   */
  getAllowedEmailsCount(): number {
    return this.allowedEmails.size
  }

  /**
   * Get the count of allowed client IDs (for debugging)
   */
  getAllowedClientIdsCount(): number {
    return this.allowedClientIds.size
  }
}

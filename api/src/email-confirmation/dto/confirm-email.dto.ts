import type { ConfirmEmail } from '@estudent/shared';
import { IsString, Matches } from 'class-validator';

export class ConfirmEmailDto implements ConfirmEmail {
  // tokenul din link: 43 de caractere base64url (litere, cifre, - si _)
  @Matches(/^[A-Za-z0-9_-]{43}$/, { message: 'Linkul de confirmare nu este valid.' })
  @IsString({ message: 'Linkul de confirmare nu este valid.' })
  token!: string;
}

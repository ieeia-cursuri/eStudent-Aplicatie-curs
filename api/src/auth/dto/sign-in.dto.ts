import type { SignIn } from '@estudent/shared';
import { IsNotEmpty, IsString } from 'class-validator';

export class SignInDto implements SignIn {
  // regulile se verifica de jos in sus (capitolul 5): intai daca exista campul
  @IsString({ message: 'Numele de utilizator este un text' })
  @IsNotEmpty({ message: 'Scrieți numele de utilizator' })
  nume_utilizator!: string;

  @IsString({ message: 'Parola este un text' })
  @IsNotEmpty({ message: 'Scrieți parola' })
  parola!: string;
}

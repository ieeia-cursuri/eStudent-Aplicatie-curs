// reflect-metadata: tipurile proprietatilor (number, string), folosite de enableImplicitConversion
import 'reflect-metadata';
import { plainToInstance, Transform, type TransformFnParams } from 'class-transformer';
import {
  IsBoolean,
  IsEmail,
  IsInt,
  IsNotEmpty,
  IsString,
  IsUrl,
  Matches,
  Max,
  Min,
  MinLength,
  ValidateIf,
  validateSync,
} from 'class-validator';

// Capitolul 13: configurarea serverului, din variabilele de mediu (sau din fisierul .env).
// readonly: dupa pornire, configurarea nu se mai schimba; compilatorul refuza orice atribuire.
export interface AppConfig {
  readonly DATABASE_URL: string;
  readonly JWT_SECRET: string;
  readonly PORT: number;
  // serviciul de email (capitolul 12); fara cheie, mailurile se scriu in consola
  readonly BREVO_API_KEY: string;
  readonly MAIL_EXPEDITOR: string;
  readonly MAIL_EXPEDITOR_NUME: string;
  readonly BREVO_SANDBOX: boolean;
  readonly APP_URL: string;
}

// "1" -> true, "0" sau lipsa -> false; orice alt text ramane text, iar @IsBoolean il refuza
function flag({ obj, key }: TransformFnParams): unknown {
  const raw: unknown = (obj as Record<string, unknown>)[key];
  if (raw === undefined || raw === '' || raw === '0') return false;
  if (raw === '1') return true;
  return raw;
}

// Regulile variabilelor, scrise cu aceiasi decoratori ca DTO-urile (capitolul 5).
// Regulile unui camp se verifica de jos in sus: regula de baza este ultima.
class EnvironmentVariables implements AppConfig {
  @Matches(/^postgres(ql)?:\/\//, { message: 'DATABASE_URL trebuie să înceapă cu postgresql://' })
  @IsString()
  @IsNotEmpty({ message: 'DATABASE_URL lipsește' })
  readonly DATABASE_URL!: string;

  // HS256 cere o cheie de cel putin 32 de octeti (capitolul 9)
  @MinLength(32, { message: 'JWT_SECRET are cel puțin 32 de caractere' })
  @IsString()
  @IsNotEmpty({ message: 'JWT_SECRET lipsește' })
  readonly JWT_SECRET!: string;

  @Max(65535, { message: 'PORT este cel mult 65535' })
  @Min(1, { message: 'PORT este cel puțin 1' })
  @IsInt({ message: 'PORT trebuie să fie un număr întreg' })
  readonly PORT: number = 3000; // valoarea implicita, daca PORT lipseste

  // cheia API Brevo este optionala: fara ea, serverul merge, dar nu trimite mailuri
  @IsString()
  readonly BREVO_API_KEY: string = '';

  // expeditorul se cere doar cand exista o cheie (ValidateIf)
  @IsEmail({}, { message: 'MAIL_EXPEDITOR trebuie să fie adresa expeditorului verificată în Brevo' })
  @ValidateIf((env: EnvironmentVariables) => env.BREVO_API_KEY.trim() !== '')
  readonly MAIL_EXPEDITOR: string = '';

  @IsString()
  readonly MAIL_EXPEDITOR_NUME: string = 'eStudent';

  @IsBoolean({ message: 'BREVO_SANDBOX este 0 sau 1' })
  @Transform(flag)
  readonly BREVO_SANDBOX: boolean = false;

  // adresa interfetei, folosita in linkurile din mailuri
  @IsUrl(
    { require_tld: false, require_protocol: true, protocols: ['http', 'https'] },
    { message: 'APP_URL trebuie să fie o adresă http:// sau https://' },
  )
  readonly APP_URL: string = 'http://localhost:5173';
}

// Functia "validate" a lui ConfigModule: primeste toate variabilele de mediu (texte)
// si intoarce configurarea verificata. O greseala opreste pornirea serverului,
// cu TOATE problemele deodata, in loc de o eroare greu de inteles mai tarziu.
export function validateEnvironment(raw: Record<string, unknown>): AppConfig {
  const env = plainToInstance(EnvironmentVariables, raw, {
    enableImplicitConversion: true, // "3000" -> 3000, dupa tipul proprietatii (number)
    exposeDefaultValues: true, // PORT = 3000 cand variabila lipseste
  });
  const errors = validateSync(env, { stopAtFirstError: true });
  if (errors.length > 0) {
    const messages = errors.flatMap((e) => Object.values(e.constraints ?? {}));
    throw new Error(`Configurarea serverului nu este validă (vezi .env.example):\n - ${messages.join('\n - ')}`);
  }
  // doar variabilele verificate; Object.freeze le face neschimbabile si in timpul rularii
  return Object.freeze({
    DATABASE_URL: env.DATABASE_URL,
    JWT_SECRET: env.JWT_SECRET,
    PORT: env.PORT,
    BREVO_API_KEY: env.BREVO_API_KEY.trim(),
    MAIL_EXPEDITOR: env.MAIL_EXPEDITOR,
    MAIL_EXPEDITOR_NUME: env.MAIL_EXPEDITOR_NUME,
    BREVO_SANDBOX: env.BREVO_SANDBOX,
    APP_URL: env.APP_URL.replace(/\/+$/, ''),
  });
}

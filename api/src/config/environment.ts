// reflect-metadata: tipurile proprietatilor (number, string), folosite de enableImplicitConversion
import 'reflect-metadata';
import { plainToInstance } from 'class-transformer';
import { IsInt, IsNotEmpty, IsString, Matches, Max, Min, MinLength, validateSync } from 'class-validator';

// Capitolul 13: configurarea serverului, din variabilele de mediu (sau din fisierul .env).
// readonly: dupa pornire, configurarea nu se mai schimba; compilatorul refuza orice atribuire.
export interface AppConfig {
  readonly DATABASE_URL: string;
  readonly JWT_SECRET: string;
  readonly PORT: number;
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
  return Object.freeze({ DATABASE_URL: env.DATABASE_URL, JWT_SECRET: env.JWT_SECRET, PORT: env.PORT });
}

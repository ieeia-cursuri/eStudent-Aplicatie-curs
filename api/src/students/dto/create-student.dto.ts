import {
  IsDateString,
  IsEmail,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  Min,
} from 'class-validator';
import type { StudentInput } from '@estudent/shared';

// DTO (Data Transfer Object): forma datelor primite de la client la crearea unui student.
// Decoratorii din class-validator descriu regulile; ValidationPipe le verifica
// inainte ca cererea sa ajunga in controler. Mesajele sunt afisate in interfata.
// Regulile unui camp se verifica de JOS in SUS, iar ValidationPipe pastreaza doar prima
// greseala a fiecarui camp: de aceea regula de baza (obligatoriu, tipul) este ultima.
// implements StudentInput: clasa trebuie sa aiba exact campurile din tipul comun (shared/),
// altfel compilarea se opreste. Decoratorii raman aici: ei nu au ce cauta in browser.
export class CreateStudentDto implements StudentInput {
  @MaxLength(50, { message: 'Numele are cel mult 50 de caractere' })
  @IsString({ message: 'Numele trebuie să fie text' })
  @IsNotEmpty({ message: 'Numele este obligatoriu' })
  nume_student!: string;

  @MaxLength(50, { message: 'Prenumele are cel mult 50 de caractere' })
  @IsString({ message: 'Prenumele trebuie să fie text' })
  @IsNotEmpty({ message: 'Prenumele este obligatoriu' })
  prenume_student!: string;

  // @IsOptional: campul poate lipsi sau poate fi null; daca exista, se verifica celelalte reguli
  @IsOptional()
  @Min(1, { message: 'Numărul matricol trebuie să fie pozitiv' })
  @IsInt({ message: 'Numărul matricol trebuie să fie un număr întreg' })
  nr_matricol?: number | null;

  @IsOptional()
  @IsDateString({ strict: true }, { message: 'Data nașterii are forma AAAA-LL-ZZ' })
  data_nasterii?: string | null;

  @IsOptional()
  @MaxLength(100, { message: 'Emailul are cel mult 100 de caractere' })
  @IsEmail({}, { message: 'Adresa de email nu este validă' })
  email?: string | null;
}

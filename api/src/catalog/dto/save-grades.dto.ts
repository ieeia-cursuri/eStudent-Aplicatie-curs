import type { GradeEntry, SaveGrades } from '@estudent/shared';
import { Type } from 'class-transformer';
import { IsArray, IsDateString, IsInt, IsOptional, Max, Min, ValidateNested } from 'class-validator';

// O linie din catalog: inscrierea studentului si nota (null = fara nota)
export class GradeEntryDto implements GradeEntry {
  @IsInt()
  pk_student_grupa!: number;

  @IsOptional() // null: nota se sterge (sau nu se adauga)
  @Max(10, { message: 'Nota este între 1 și 10' })
  @Min(1, { message: 'Nota este între 1 și 10' })
  @IsInt({ message: 'Nota este un număr întreg' })
  nota!: number | null;
}

// Catalogul trimis de profesor: grupa, disciplina, anul universitar, data examenului si notele
export class SaveGradesDto implements SaveGrades {
  @IsInt()
  grupa!: number;

  @IsInt()
  disciplina!: number;

  @IsInt()
  an!: number;

  @IsDateString({ strict: true }, { message: 'Data examenului are forma AAAA-LL-ZZ' })
  data_examen!: string;

  // fiecare element al listei se verifica dupa regulile din GradeEntryDto;
  // @Type spune ce clasa sa construiasca pentru elemente (JSON-ul nu are tipuri)
  @ValidateNested({ each: true })
  @Type(() => GradeEntryDto)
  @IsArray()
  note!: GradeEntryDto[];
}

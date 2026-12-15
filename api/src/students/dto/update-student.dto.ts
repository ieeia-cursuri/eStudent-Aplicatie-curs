import type { StudentInput } from '@estudent/shared';
import { PartialType } from '@nestjs/mapped-types';
import { CreateStudentDto } from './create-student.dto.js';

// La modificare (PATCH), toate campurile sunt optionale: trimitem doar ce se schimba.
// PartialType copiaza regulile din CreateStudentDto si adauga @IsOptional() fiecarui camp.
export class UpdateStudentDto extends PartialType(CreateStudentDto) implements Partial<StudentInput> {}

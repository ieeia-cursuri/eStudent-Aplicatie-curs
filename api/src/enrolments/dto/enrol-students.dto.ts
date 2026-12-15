import type { EnrolStudents } from '@estudent/shared';
import { PickType } from '@nestjs/swagger';
import { ArrayNotEmpty, IsArray, IsInt } from 'class-validator';
import { StudentGroupDto } from './student-group.dto.js';

// Inscrierea mai multor studenti in aceeasi grupa si acelasi an universitar.
// PickType ia din StudentGroupDto doar campurile grupei si anului, cu regulile lor;
// in locul unui singur pk_student avem lista "studenti".
export class EnrolStudentsDto
  extends PickType(StudentGroupDto, ['pk_grupa', 'pk_an_universitar'])
  implements EnrolStudents
{
  @IsInt({ each: true, message: 'Studenții se dau prin cheile lor (numere întregi)' })
  @ArrayNotEmpty({ message: 'Alegeți cel puțin un student' })
  @IsArray()
  studenti!: number[];
}

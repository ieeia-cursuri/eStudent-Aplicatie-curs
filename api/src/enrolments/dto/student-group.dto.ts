import { IsInt, Min } from 'class-validator';

// Campurile unei linii din tabela studenti_grupe (inscrierea unui student intr-o grupa,
// intr-un an universitar), cu regulile lor. Alte DTO-uri aleg din ele (PickType).
export class StudentGroupDto {
  @Min(1)
  @IsInt({ message: 'Studentul se dă prin cheia lui (număr întreg)' })
  pk_student!: number;

  @Min(1)
  @IsInt({ message: 'Grupa se dă prin cheia ei (număr întreg)' })
  pk_grupa!: number;

  @Min(1)
  @IsInt({ message: 'Anul universitar se dă prin cheia lui (număr întreg)' })
  pk_an_universitar!: number;
}

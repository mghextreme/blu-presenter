import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  ManyToOne,
  JoinColumn,
  CreateDateColumn,
  UpdateDateColumn,
  VirtualColumn,
} from 'typeorm';
import { SongPart } from './song-part.entity';
import { Organization } from './organization.entity';
import { SongReference } from './song-reference.entity';

@Entity({ name: 'songs' })
export class Song {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({
    nullable: true,
  })
  orgId: number | null;

  @Column({ type: 'varchar', length: 255 })
  title: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  artist: string | null;

  @Column({
    nullable: true,
    default: null,
    type: 'char',
    length: 2,
  })
  language: string | null;

  @Column({
    type: 'json',
    array: true,
    select: false,
    default: () => "'[]'",
    nullable: false,
  })
  blocks: SongPart[];

  @ManyToOne(() => Organization, (organization) => organization.songs, {
    createForeignKeyConstraints: true,
  })
  @JoinColumn({ name: 'orgId' })
  organization: Organization;

  @Column({
    type: 'json',
    array: true,
    select: false,
    default: () => "'[]'",
    nullable: false,
  })
  references: SongReference[];

  @Column({
    nullable: true,
    default: null,
    type: 'varchar',
    length: 32,
  })
  secret: string | null;

  @Column({ type: 'smallint', nullable: true, default: null })
  bpm: number | null;

  @Column({ type: 'varchar', length: 4, nullable: true, default: null })
  musicalKey: string | null;

  @Column({ type: 'text', array: true, default: () => "'{}'" })
  tags: string[];

  @Column({ type: 'text', nullable: true, default: null })
  notes: string | null;

  @Column({ type: 'integer', nullable: true, default: null })
  copiedFromId: number | null;

  @Column({ type: 'timestamp', nullable: true, default: null })
  copiedAt: Date | null;

  @Column({ type: 'tsvector', select: false, insert: false, update: false })
  searchVector: string;

  @Column({ type: 'text', select: false, insert: false, update: false })
  searchText: string;

  @VirtualColumn({
    query: (alias: string) =>
      `SELECT jsonb_path_exists(${alias}.blocks::jsonb, '$[*].lines[*] ? (@.type == "chords")')`,
  })
  hasChords: boolean;

  @CreateDateColumn({
    type: 'timestamp',
    default: () => 'CURRENT_TIMESTAMP(6)',
  })
  createdAt: Date;

  @UpdateDateColumn({
    type: 'timestamp',
    default: () => 'CURRENT_TIMESTAMP(6)',
    onUpdate: 'CURRENT_TIMESTAMP(6)',
  })
  updatedAt: Date;
}

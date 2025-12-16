import { Entity, Column, PrimaryGeneratedColumn, CreateDateColumn, ManyToOne, JoinColumn } from 'typeorm';
import { ObjectType, Field, ID } from '@nestjs/graphql';
import { User } from '../../user/entities/user.entity';

@Entity('blogs')
@ObjectType()
export class Blog {
  @PrimaryGeneratedColumn('uuid')
  @Field(() => ID)
  id: string;

  @Column()
  @Field()
  title: string;

  @Column('text')
  @Field()
  content: string;

  @Column()
  @Field()
  authorId: string;

  @ManyToOne(() => User, user => user.blogs)
  @JoinColumn({ name: 'authorId' })
  @Field(() => User)
  author: User;

  @CreateDateColumn()
  @Field()
  createdAt: Date;
}

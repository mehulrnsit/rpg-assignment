import { InputType, Field } from '@nestjs/graphql';
import { IsNotEmpty, MinLength } from 'class-validator';

@InputType()
export class CreateBlogDto {
  @Field()
  @IsNotEmpty()
  @MinLength(3)
  title: string;

  @Field()
  @IsNotEmpty()
  @MinLength(10)
  content: string;
}

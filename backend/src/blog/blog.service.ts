import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Blog } from './entities/blog.entity';
import { CreateBlogDto } from './dto/create-blog.dto';
import { User } from '../user/entities/user.entity';

@Injectable()
export class BlogService {
  constructor(
    @InjectRepository(Blog)
    private blogRepository: Repository<Blog>,
  ) {}

  async create(createBlogDto: CreateBlogDto, user: User): Promise<Blog> {
    try {
      console.log('Creating blog:', { title: createBlogDto.title, authorId: user.id });
      
      const blog = this.blogRepository.create({
        ...createBlogDto,
        authorId: user.id,
        author: user, // Set the author directly
      });
      
      console.log('Blog entity created, saving to database...');
      const savedBlog = await this.blogRepository.save(blog);
      console.log('Blog saved successfully:', { id: savedBlog.id, title: savedBlog.title });
      
      // Return the saved blog with author already set
      return savedBlog;
    } catch (error) {
      console.error('Error creating blog:', error);
      throw error;
    }
  }

  async findAll(): Promise<Blog[]> {
    return this.blogRepository.find({
      relations: ['author'],
      order: {
        createdAt: 'DESC',
      },
    });
  }

  async findOne(id: string): Promise<Blog> {
    return this.blogRepository.findOne({
      where: { id },
      relations: ['author'],
    });
  }

  async findByUser(userId: string): Promise<Blog[]> {
    return this.blogRepository.find({
      where: { authorId: userId },
      relations: ['author'],
      order: {
        createdAt: 'DESC',
      },
    });
  }

  async deleteAll(): Promise<void> {
    await this.blogRepository.clear();
  }
}

import { Resolver, Query, Mutation, Args, ID } from '@nestjs/graphql';
import { UseGuards } from '@nestjs/common';
import { BlogService } from './blog.service';
import { Blog } from './entities/blog.entity';
import { CreateBlogDto } from './dto/create-blog.dto';
import { GqlAuthGuard } from '../auth/gql-auth.guard';
import { CurrentUser } from '../auth/current-user.decorator';
import { User } from '../user/entities/user.entity';
import { NotificationGateway } from '../notification/notification.gateway';

@Resolver(() => Blog)
export class BlogResolver {
  constructor(
    private blogService: BlogService,
    private notificationGateway: NotificationGateway,
  ) {}

  @Mutation(() => Blog)
  @UseGuards(GqlAuthGuard)
  async createBlog(
    @Args('input') createBlogDto: CreateBlogDto,
    @CurrentUser() user: User,
  ): Promise<Blog> {
    try {
      console.log('Starting createBlog for user:', user.username);
      
      const blog = await this.blogService.create(createBlogDto, user);
      console.log('Blog created successfully:', blog.id);
      
      try {
        console.log('Notifying WebSocket clients...');
        this.notificationGateway.notifyNewBlog(blog);
        console.log('WebSocket notification sent');
      } catch (wsError) {
        console.warn('WebSocket notification error (non-critical):', wsError);
        // Don't throw - WebSocket error shouldn't break the response
      }
      
      return blog;
    } catch (error) {
      console.error('Error in createBlog:', error);
      throw error;
    }
  }

  @Query(() => [Blog])
  async blogs(): Promise<Blog[]> {
    return this.blogService.findAll();
  }

  @Query(() => Blog, { nullable: true })
  async blog(@Args('id', { type: () => ID }) id: string): Promise<Blog> {
    return this.blogService.findOne(id);
  }

  @Query(() => [Blog])
  @UseGuards(GqlAuthGuard)
  async myBlogs(@CurrentUser() user: User): Promise<Blog[]> {
    return this.blogService.findByUser(user.id);
  }

  @Mutation(() => Boolean)
  async deleteAllBlogs(): Promise<boolean> {
    await this.blogService.deleteAll();
    return true;
  }
}

import {
  WebSocketGateway,
  WebSocketServer,
  OnGatewayConnection,
  OnGatewayDisconnect,
  OnGatewayInit,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { Blog } from '../blog/entities/blog.entity';

@WebSocketGateway({
  cors: {
    origin: 'http://localhost:5173',
    methods: ['GET', 'POST'],
    credentials: true,
  },
  allowEIO3: true,
  transports: ['polling', 'websocket'],
  path: '/socket.io',
  pingInterval: 25000,
  pingTimeout: 60000,
})
export class NotificationGateway
  implements OnGatewayConnection, OnGatewayDisconnect, OnGatewayInit
{
  @WebSocketServer()
  server: Server;

  private connectedClients = new Set<string>();

  afterInit() {
    console.log('WebSocket Gateway initialized');
  }

  handleConnection(client: Socket) {
    this.connectedClients.add(client.id);
    console.log(`Client connected: ${client.id}`);
    console.log(`Transport: ${client.conn.transport.name}`);
  }

  handleDisconnect(client: Socket) {
    this.connectedClients.delete(client.id);
    console.log(`Client disconnected: ${client.id}`);
  }

  notifyNewBlog(blog: Blog) {
    if (this.connectedClients.size === 0) {
        console.log('No connected clients to notify about new blog:', blog.title);
      return
    }

    this.server.emit('newBlog', {
      id: blog.id,
      title: blog.title,
      content: blog.content,
      author: {
        id: blog.author.id,
        username: blog.author.username,
      },
      createdAt: blog.createdAt,
    })
  }
}

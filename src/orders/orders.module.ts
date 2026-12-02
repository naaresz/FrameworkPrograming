import { Module } from '@nestjs/common';
import { OrdersController } from './orders.controller.js';
import { OrdersService } from './orders.service.js';
import { Order } from './entities/order.entity.js';
import { Customer } from '../customers/entities/customers.entity.js';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Book } from '../books/entities/book-entity.js';
import { OrderItem } from '../order_items/entities/order-item.entity.js';

@Module({
  imports: [TypeOrmModule.forFeature([Order, Customer, Book, OrderItem])],
  controllers: [OrdersController],
  providers: [OrdersService],
  exports: [OrdersService]
})
export class OrdersModule {}

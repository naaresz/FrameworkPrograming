
import {Injectable,NotFoundException,ConflictException,BadRequestException} from '@nestjs/common';
import { DataSource } from 'typeorm';
import { Order } from './entities/order.entity.js';
import { CreateOrderDto } from './dto/create-order.dto.js';
import { UpdateOrderDto } from './dto/update-order.dto.js';
import { Customer } from '../customers/entities/customers.entity.js';
import { OrderItem } from '../order_items/entities/order-item.entity.js';
import { Book } from '../books/entities/book-entity.js';

@Injectable()
export class OrdersService {
    constructor(
        private readonly dataSource: DataSource
    ) {}

    // MEMBUAT ORDER (TRANSAKSI ACID)
    async create(orderData: CreateOrderDto) {
        return this.dataSource.transaction(
            async (manager) => {
                const customerRepository = manager.getRepository(Customer);
                const orderRepository = manager.getRepository(Order);
                const bookRepository = manager.getRepository(Book);
                const orderItemRepository = manager.getRepository(OrderItem);
                const customer = await customerRepository.findOne({
                    where: { id: orderData.customerId }
                });
                if (!customer) {
                    throw new NotFoundException('Customer tidak ditemukan');
                }
                const existingOrder = await orderRepository.findOne({
                    where: { orderNumber: orderData.orderNumber }
                });
                if (existingOrder) {
                    throw new ConflictException('Nomor order sudah digunakan');
                }
                const order = orderRepository.create({
                    customer: customer,
                    orderNumber: orderData.orderNumber,
                    status: orderData.status,
                    totalAmount: 0
                });
                const savedOrder = await orderRepository.save(order);
                let totalAmount = 0;
                for (const item of orderData.items) {
                    const book = await bookRepository.findOne({
                        where: { id: item.bookId },
                        lock: { mode: 'pessimistic_write' }
                    });
                    if (!book) {
                        throw new NotFoundException(
                            `Buku dengan ID ${item.bookId} tidak ditemukan`
                        );
                    }
                    if (item.quantity <= 0) {
                        throw new BadRequestException(
                            'Jumlah buku harus lebih dari 0'
                        );
                    }
                    if (book.stock < item.quantity) {
                        throw new BadRequestException(
                            `Stok buku ${book.title} tidak mencukupi`
                        );
                    }
                    book.stock -= item.quantity;

                    await bookRepository.save(book);
                    const subtotal = Number(book.price) * item.quantity;
                    totalAmount += subtotal;
                    const orderDetail = orderItemRepository.create({
                        order: savedOrder,
                        book: book,
                        quantity: item.quantity,
                        price: book.price,
                        subtotal: subtotal
                    });
                    await orderItemRepository.save(orderDetail);
                }
                savedOrder.totalAmount = totalAmount;

                await orderRepository.save(savedOrder);
                
                return {
                    message: 'Order berhasil dibuat',
                    data: savedOrder
                };
            }
        );
    }

    async findAll() {
        const orderRepository = this.dataSource.getRepository(Order);

        return orderRepository.find({
            relations: {
                customer: true,
                orderItems: {
                    book: true
                }
            }
        });
    }

    async findById(id: string) {
        const orderRepository = this.dataSource.getRepository(Order);
        const order = await orderRepository.findOne({
            where: { id },
            relations: {
                customer: true,
                orderItems: {
                    book: true
                }
            }
        });

        if (!order) {
            throw new NotFoundException('Order tidak ditemukan');
        }

        return order;
    }

    async update(id: string, updateOrderDto: UpdateOrderDto) {
        const orderRepository = this.dataSource.getRepository(Order);
        const order = await this.findById(id);
        Object.assign(order, updateOrderDto);
        return orderRepository.save(order);
    }

    async remove(id: string) {
        const orderRepository = this.dataSource.getRepository(Order);
        const order = await this.findById(id);
        await orderRepository.remove(order);
        return {
            message: 'Order berhasil dihapus'
        };
    }
}

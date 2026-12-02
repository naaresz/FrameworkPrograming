
import {
    IsNotEmpty,
    IsString,
    IsNumber,
    Min,
    IsArray,
    ValidateNested
} from "class-validator";

import { Type } from "class-transformer";

export class CreateOrderItemDto {
    @IsNotEmpty({ message: "Book ID harus diisi" })
    @IsString()
    readonly bookId: string;

    @IsNumber()
    @Min(1, { message: "Jumlah buku minimal 1" })
    readonly quantity: number;
}

export class CreateOrderDto {
    @IsNotEmpty({ message: "Customer ID harus diisi" })
    @IsString()
    readonly customerId: string;

    @IsNotEmpty({ message: "Nomor order harus diisi" })
    @IsString()
    readonly orderNumber: string;

    @IsNotEmpty({ message: "Status order harus diisi" })
    @IsString()
    readonly status: string;

    @IsArray()
    @ValidateNested({ each: true })
    @Type(() => CreateOrderItemDto)
    readonly items: CreateOrderItemDto[];
}

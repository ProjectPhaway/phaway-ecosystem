import { Body, Controller, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles, RolesGuard } from '../auth/roles.guard';
import { ComplaintsService } from './complaints.service';
import { AnswerComplaintDto, CreateComplaintDto } from './dto/complaint.dto';

@ApiTags('reclamaciones')
@Controller('complaints')
export class ComplaintsController {
  constructor(private readonly complaints: ComplaintsService) {}

  @Throttle({ default: { ttl: 60_000, limit: 5 } })
  @Post()
  create(@Body() dto: CreateComplaintDto) {
    return this.complaints.create(dto);
  }
}

@ApiTags('reclamaciones')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('admin')
@Controller('admin/complaints')
export class AdminComplaintsController {
  constructor(private readonly complaints: ComplaintsService) {}

  @Get()
  list() {
    return this.complaints.list();
  }

  @Patch(':id/answer')
  answer(@Param('id') id: string, @Body() dto: AnswerComplaintDto) {
    return this.complaints.answer(id, dto.response);
  }
}

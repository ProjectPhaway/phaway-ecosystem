import { Body, Controller, Delete, Get, Param, Patch, Post, Put, UseGuards } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles, RolesGuard } from '../auth/roles.guard';
import { CoverageDto, TeamDto } from './dto/team.dto';
import { TeamsService } from './teams.service';

@ApiTags('equipos')
@Controller('teams')
export class TeamsController {
  constructor(private readonly teams: TeamsService) {}

  @Get()
  list() {
    return this.teams.list();
  }

  @Get('coverage')
  coverage() {
    return this.teams.getCoverage();
  }
}

@ApiTags('equipos')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('admin', 'marketing')
@Controller('admin/teams')
export class AdminTeamsController {
  constructor(private readonly teams: TeamsService) {}

  @Post()
  create(@Body() dto: TeamDto) {
    return this.teams.create(dto);
  }

  @Put('coverage')
  setCoverage(@Body() dto: CoverageDto) {
    return this.teams.setCoverage(dto.departments);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: TeamDto) {
    return this.teams.update(id, dto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.teams.remove(id);
  }
}

import { Module } from '@nestjs/common';
import { AdminTeamsController, TeamsController } from './teams.controller';
import { TeamsService } from './teams.service';

@Module({
  controllers: [TeamsController, AdminTeamsController],
  providers: [TeamsService],
})
export class TeamsModule {}

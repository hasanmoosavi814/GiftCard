import { ThrottlerGuard, ThrottlerModule } from "@nestjs/throttler";
import { DEFAULT_RATE_LIMIT } from "@auth/utils/auth.constants";
import { AccessTokenGuard } from "@auth/guards/access-token.guard";
import { ActorThrottleGuard } from "@auth/guards/actor-throttle.guard";
import { SessionService } from "@auth/session.service";
import { AuthController } from "@auth/auth.controller";
import { AuthService } from "@auth/auth.service";
import { RolesGuard } from "@auth/guards/roles.guard";
import { APP_GUARD } from "@nestjs/core";
import { JwtModule } from "@nestjs/jwt";
import { CsrfGuard } from "@auth/guards/csrf.guard";
import { Module } from "@nestjs/common";

@Module({
  imports: [
    JwtModule.register({}),
    ThrottlerModule.forRoot([DEFAULT_RATE_LIMIT]),
  ],
  controllers: [AuthController],
  providers: [
    AuthService,
    SessionService,
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    { provide: APP_GUARD, useClass: CsrfGuard },
    { provide: APP_GUARD, useClass: AccessTokenGuard },
    { provide: APP_GUARD, useClass: ActorThrottleGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
  ],
})
export class AuthModule {}

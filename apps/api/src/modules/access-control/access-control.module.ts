import { Global, Module } from "@nestjs/common";
import { PermissionGuard } from "../../common/guards/permission.guard";
import { AccessControlController } from "./access-control.controller";
import { AccessControlService } from "./access-control.service";

@Global()
@Module({
  controllers: [AccessControlController],
  providers: [AccessControlService, PermissionGuard],
  exports: [AccessControlService, PermissionGuard],
})
export class AccessControlModule {}

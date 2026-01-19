import { Module, Global } from '@nestjs/common';
import { WarrantyDemoService } from './warranty-demo.service';

@Global()
@Module({
  providers: [WarrantyDemoService],
  exports: [WarrantyDemoService],
})
export class WarrantyDemoModule {}


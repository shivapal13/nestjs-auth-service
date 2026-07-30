import { SetMetadata } from '@nestjs/common';

export const OWNERSHIP_KEY = 'check_ownership';

export interface OwnershipOptions {
  model: 'customerRecord'; 
  paramKey?: string;       
}

export const CheckOwnership = (options: OwnershipOptions) =>
  SetMetadata(OWNERSHIP_KEY, options);
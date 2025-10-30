
export enum Role {
  User = 'user',
  Model = 'model',
  PartnerA = 'partnerA',
  PartnerB = 'partnerB',
}

export interface Message {
  role: Role;
  text: string;
}

export enum ChatMode {
  Selector,
  Single,
  Couples,
}

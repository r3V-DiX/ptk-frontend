// src/features/clients/services/clients.service.ts

import { ptkClient } from "@/lib/api/client";

export interface Client {
  id:            string;
  name:          string;
  industry:      string | null;
  website:       string | null;
  contact_name:  string | null;
  contact_email: string | null;
  notes:         string | null;
  is_deleted:    boolean;
  created_at:    string;
  updated_at:    string | null;
}

export interface CreateClientDto {
  name:          string;
  industry?:     string;
  website?:      string;
  contact_name?: string;
  contact_email?:string;
  notes?:        string;
}

export interface UpdateClientDto extends Partial<CreateClientDto> {}

export const ClientsService = {
  listAll: ()                              => ptkClient.get<Client[]>("/api/v1/clients/"),
  get:     (id: string)                   => ptkClient.get<Client>(`/api/v1/clients/${id}/`),
  create:  (data: CreateClientDto)        => ptkClient.post<Client>("/api/v1/clients/", data),
  update:  (id: string, data: UpdateClientDto) => ptkClient.patch<Client>(`/api/v1/clients/${id}/`, data),
  delete:  (id: string)                   => ptkClient.delete(`/api/v1/clients/${id}/`),
};
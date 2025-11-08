import { useQuery } from "@tanstack/react-query";
import api from "../../../services/api";

export interface AdminDoctorSummary {
  id: string;
  first_name: string;
  last_name: string;
  email?: string;
}

export function useAdminDoctors() {
  const { data: doctors = [], isLoading, error, refetch } = useQuery<AdminDoctorSummary[]>({
    queryKey: ["admin-doctors"],
    queryFn: async () => {
      const { data } = await api.get("/admin/users", { params: { role: "DOCTOR" } });
      return data as AdminDoctorSummary[];
    },
  });

  return {
    doctors,
    isLoading,
    error,
    refetch,
  };
}

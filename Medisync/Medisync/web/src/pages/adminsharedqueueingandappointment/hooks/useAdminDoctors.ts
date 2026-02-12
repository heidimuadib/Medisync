import { useQuery } from "@tanstack/react-query";
import api from "../../../services/api";

export interface AdminDoctorSummary {
  id: string;
  first_name: string;
  last_name: string;
  email?: string;
  is_active?: boolean;
}

export function useAdminDoctors() {
  const { data: doctors = [], isLoading, error, refetch } = useQuery<AdminDoctorSummary[]>({
    queryKey: ["admin-doctors"],
    queryFn: async () => {
      const { data } = await api.get("/admin/users", { params: { role: "DOCTOR" } });
      // Filter out deactivated doctors so they don't appear in queueing/appointment selectors
      return (data as AdminDoctorSummary[]).filter((d) => d.is_active !== false);
    },
  });

  return {
    doctors,
    isLoading,
    error,
    refetch,
  };
}

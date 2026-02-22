import { useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import api from "../../../services/api";
import { useSocket } from "../../../context/SocketContext";

export interface AdminDoctorSummary {
  id: string;
  first_name: string;
  last_name: string;
  email?: string;
  is_active?: boolean;
}

export function useAdminDoctors() {
  const queryClient = useQueryClient();
  const { socket, isConnected } = useSocket();

  const { data: doctors = [], isLoading, error, refetch } = useQuery<AdminDoctorSummary[]>({
    queryKey: ["admin-doctors"],
    queryFn: async () => {
      const { data } = await api.get("/admin/users", { params: { role: "DOCTOR" } });
      // Filter out deactivated doctors so they don't appear in queueing/appointment selectors
      return (data as AdminDoctorSummary[]).filter((d) => d.is_active !== false);
    },
  });

  // Listen for real-time user status changes (activate/deactivate)
  useEffect(() => {
    if (!socket || !isConnected) return;

    const handleUserStatusChanged = (data: any) => {
      if (data?.role === 'DOCTOR') {
        queryClient.invalidateQueries({ queryKey: ["admin-doctors"] });
      }
    };

    socket.on('user:status_changed', handleUserStatusChanged);
    return () => {
      socket.off('user:status_changed', handleUserStatusChanged);
    };
  }, [socket, isConnected, queryClient]);

  return {
    doctors,
    isLoading,
    error,
    refetch,
  };
}

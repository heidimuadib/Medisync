import React from 'react';
import {
  Box, Typography, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow,
} from '@mui/material';
import type { DoctorQueueEntry } from '../brain/doctorQueueTypes';

/**
 * Doctor queue list — a table, not a card belt. Status is plain text in
 * its own column; no per-status colour. Rows are selectable by click,
 * Enter, or Space.
 */

interface Props {
  patients: DoctorQueueEntry[];
  onSelectPatient: (patient: DoctorQueueEntry) => void;
  currentFilter: string;
}

const FILTER_TITLES: Record<string, string> = {
  ALL: 'All patients',
  SERVING: 'Serving patients',
  DONE: 'Done patients',
};

export const DoctorQueueList: React.FC<Props> = ({ patients, onSelectPatient, currentFilter }) => {
  const title = FILTER_TITLES[currentFilter] ?? 'Next in line';

  return (
    <Box sx={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '6px', p: 3 }}>
      <Typography variant="subtitle2" sx={{ color: 'text.secondary', mb: 2 }}>
        {title} ({patients.length})
      </Typography>

      {patients.length > 0 ? (
        <TableContainer>
          <Table aria-label="Doctor queue" size="small">
            <TableHead>
              <TableRow>
                <TableCell>Queue no.</TableCell>
                <TableCell>Patient</TableCell>
                <TableCell>Checked in</TableCell>
                <TableCell>Type</TableCell>
                <TableCell>Status</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {patients.map((entry) => (
                <TableRow
                  key={entry.id}
                  hover
                  tabIndex={0}
                  onClick={() => onSelectPatient(entry)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onSelectPatient(entry);
                    }
                  }}
                  sx={{ cursor: 'pointer' }}
                >
                  <TableCell sx={{ fontWeight: 800, fontVariantNumeric: 'tabular-nums' }}>
                    {entry.queue_number}
                  </TableCell>
                  <TableCell>{entry.patient_name}</TableCell>
                  <TableCell>
                    {entry.check_in_time
                      ? new Date(entry.check_in_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                      : '---'}
                  </TableCell>
                  <TableCell>{entry.queue_type?.toUpperCase() ?? '---'}</TableCell>
                  <TableCell>{entry.status}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      ) : (
        <Box sx={{ width: '100%', py: 8, textAlign: 'center' }}>
          <Typography variant="body1" sx={{ color: 'text.secondary' }}>
            No candidates in the upcoming queue
          </Typography>
        </Box>
      )}
    </Box>
  );
};

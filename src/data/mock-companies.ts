export type MockCompany = {
  id: string;
  name: string;
  runIds: string[];
};

export const mockCompanies: MockCompany[] = [
  {
    id: 'cvision',
    name: 'Cvision',
    runIds: [
      'batch_9942_cvision_run_1',
      'batch_9942_cvision_run_2',
      'batch_9942_cvision_run_3',
    ],
  },
  {
    id: 'im',
    name: 'IM',
    runIds: [
      'batch_9942_im_run_1',
      'batch_9942_im_run_2',
      'batch_9942_im_run_3',
    ],
  },
];

import { apiRequest } from '@/api/client';
import { createSubjectCatalogClient } from '@/api/subjects/catalog';
import SubjectCatalogScreen from '@/features/subjects/SubjectCatalogScreen';

const client = createSubjectCatalogClient(apiRequest);

export default function SubjectsRoute() {
  return <SubjectCatalogScreen client={client} />;
}

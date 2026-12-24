import {base44} from "@/api/base44Client";
const upload=payload=>base44.integrations.Core.UploadPrivateFile(payload);
export function useImageUpload(){return upload;}

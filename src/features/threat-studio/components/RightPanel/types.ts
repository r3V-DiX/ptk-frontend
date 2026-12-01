import type { CanvasDataFlow } from '../ThreatCanvas';

export interface RightPanelProps {
  threats: any[];
  dataFlows?: any[];
  components?: any[];
  boundaries?: any[];
  attackPaths?: any[];
  crownJewels?: any[];
  selectedAttackPath?: any | null;
  onSelectAttackPath?: (path: any | null) => void;
  selectedComponent: any | null;
  onClearSelectedComponent: () => void;
  selectedThreat?: any | null;
  onSelectThreat?: (threat: any | null) => void;
  selectedFlow?: CanvasDataFlow | null;
  onClearSelectedFlow?: () => void;
  onEditFlow?: (flow: CanvasDataFlow) => void;
  onSelectThreatToVerify: (threat: any) => void;
  hasTarget: boolean;
  evidenceRecords?: any[];
  onRevalidate?: () => void;
  isRevalidating?: boolean;
  onDeleteComponent?: (componentId: string) => void;
  onUpdateComponent?: (componentId: string, payload: any) => Promise<void>;
  onCreateCustomThreat?: (payload: any) => Promise<void>;
  modelId?: string;
  onUpdateThreat?: (threatId: string, payload: any) => Promise<void>;
  onDeleteThreat?: (threatId: string, payload?: any) => Promise<void>;
  isDraft?: boolean;
}

import { Text } from '@react-email/components';
import { BaseLayout, emailStyles } from './BaseLayout';

export interface ComplaintReceiptProps {
  code: string;
  name: string;
  type: 'reclamo' | 'queja';
  productDetail: string;
  detail: string;
  consumerRequest: string;
  dueDate: string;
}

export function ComplaintReceipt(p: ComplaintReceiptProps) {
  return (
    <BaseLayout preview={`Constancia ${p.code} del Libro de Reclamaciones.`}>
      <Text style={emailStyles.heading}>Constancia {p.code}</Text>
      <Text style={emailStyles.paragraph}>
        Se registró {p.type === 'queja' ? 'una queja' : 'un reclamo'} a nombre de <strong>{p.name}</strong> en el
        Libro de Reclamaciones de Phaway.
      </Text>
      <Text style={emailStyles.paragraph}>Producto o servicio: {p.productDetail}</Text>
      <Text style={emailStyles.paragraph}>Detalle: {p.detail}</Text>
      <Text style={emailStyles.paragraph}>Pedido del consumidor: {p.consumerRequest}</Text>
      <Text style={emailStyles.dim}>Fecha límite de respuesta: {p.dueDate}.</Text>
    </BaseLayout>
  );
}

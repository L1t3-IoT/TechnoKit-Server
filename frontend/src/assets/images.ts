/**
 * Усі фото та ілюстрації макета.
 */
export const images: Record<string, string | null> = {
  drone: '/images/drone-exploded.jpg', // Головна: розібраний дрон
  droneDefault: '/images/drone-fpv.jpg',
  // Навчання
  lesson1: '/images/drone-fpv.jpg',
  lesson2: '/images/part-esc.jpg',
  lesson3: '/images/part-battery.jpg',
  lesson4: '/images/part-motor.jpg',
  lesson5: '/images/part-fc.jpg',
  lesson6: '/images/part-frame.jpg',
  // Деталі (основні та додаткові категорії)
  partFrame: '/images/part-frame.jpg',
  partMotor: '/images/part-motor.jpg',
  partEsc: '/images/part-esc.jpg',
  partFc: '/images/part-fc.jpg',
  partProp: '/images/part-prop.jpg',
  partBattery: '/images/part-battery.jpg',
  partVtx: '/images/part-vtx.jpg',
  partCamera: '/images/part-camera.jpg',
  partRx: '/images/part-rx.jpg',
  partAntenna: '/images/part-antenna.jpg',
  partGps: '/images/part-gps.svg',
  // Перевірка збірки: ілюстрації перевірок
  checkMount: '/images/part-frame.jpg',
  checkVoltage: '/images/part-battery.jpg',
  checkProp: '/images/part-prop.jpg',
  checkCurrent: '/images/part-esc.jpg',
  checkWiring: '/images/part-fc.jpg',
  // Перевірка збірки: картки «Усуньте проблеми»
  altProp: '/images/part-prop.jpg',
  altBattery: '/images/part-battery.jpg',
  altWiring: '/images/part-fc.jpg',
};

/** Запасне зображення категорії, коли в деталі немає власного фото. */
export const categoryImage: Record<string, string> = {
  frames: 'partFrame',
  motors: 'partMotor',
  esc: 'partEsc',
  'flight-controllers': 'partFc',
  props: 'partProp',
  batteries: 'partBattery',
  vtx: 'partVtx',
  cameras: 'partCamera',
  receivers: 'partRx',
  antennas: 'partAntenna',
  gps: 'partGps',
};

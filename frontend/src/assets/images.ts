/**
 * Усі фото та ілюстрації макета.
 */
export const images: Record<string, string | null> = {
  drone: '/images/drone-exploded.jpg', // Головна: розібраний дрон
  droneDefault: '/images/drone-fpv.svg',
  // Навчання
  lesson1: '/images/drone-fpv.svg',
  lesson2: '/images/part-esc.svg',
  lesson3: '/images/part-battery.jpg',
  lesson4: '/images/part-motor.svg',
  lesson5: '/images/part-fc.svg',
  lesson6: '/images/part-frame.jpg',
  // Деталі (основні та додаткові категорії)
  partFrame: '/images/part-frame.jpg',
  partMotor: '/images/part-motor.svg',
  partEsc: '/images/part-esc.svg',
  partFc: '/images/part-fc.svg',
  partProp: '/images/part-prop.svg',
  partBattery: '/images/part-battery.jpg',
  partVtx: '/images/part-vtx.jpg',
  partCamera: '/images/part-camera.jpg',
  partRx: '/images/part-rx.svg',
  partAntenna: '/images/part-antenna.svg',
  partGps: '/images/part-gps.svg',
  // Перевірка збірки: ілюстрації перевірок
  checkMount: '/images/part-frame.jpg',
  checkVoltage: '/images/part-battery.jpg',
  checkProp: '/images/part-prop.svg',
  checkCurrent: '/images/part-esc.svg',
  checkWiring: '/images/part-fc.svg',
  // Перевірка збірки: картки «Усуньте проблеми»
  altProp: '/images/part-prop.svg',
  altBattery: '/images/part-battery.jpg',
  altWiring: '/images/part-fc.svg',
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

import { images } from '../constants/images'
import type { Product } from '../types/store.types'
export const categories = [
  "All Products",
  "CPUs & PLCs",
  "I/O Modules",
  "HMI",
  "Power & Memory",
  "Communication",
  "Instrumentation",
  "Accessories"
]

export const products: Product[] = [
  {
    "id": "6es7510-1dj01-0ab0",
    "name": "CPU 1510",
    "partNumber": "6ES7510-1DJ01-0AB0",
    "category": "CPUs & PLCs",
    "shortDescription": "SIMATIC DP, CPU 1510SP-1 PN for ET 200SP, Central processing unit with Work memory 100 KB for program and 750 KB for data, 1st interface: PROFINET IRT with 3-port switch, 72 ns bit performance, SIMATIC Memory Card required, BusAdapter required for Port 1 and 2",
    "stock": "Available on request",
    "price": null,
    "image": images.cPU1510
  },
  {
    "id": "6es7516-3an02-0ab0",
    "name": "CPU 1516",
    "partNumber": "6ES7516-3AN02-0AB0",
    "category": "CPUs & PLCs",
    "shortDescription": "SIMATIC S7-1500, CPU 1516-3 PN/DP, central processing unit with 1 MB work memory for program and 5 MB for data, 1st interface: PROFINET IRT with 2-port switch, 2nd interface: PROFINET RT, 3rd interface: PROFIBUS, 10 ns bit performance, SIMATIC Memory Card required",
    "stock": "Available on request",
    "price": null,
    "image": images.cPU1516
  },
  {
    "id": "6es7155-6au01-0bn0",
    "name": "ET 200SP [IM]",
    "partNumber": "6ES7155-6AU01-0BN0",
    "category": "Communication",
    "shortDescription": "SIMATIC ET 200SP, PROFINET interface module IM 155-6PN Standard, max. 32 I/O modules, and 16 ET 200AL modules, single hot swap, incl. server module (6ES7193-6PA00-0AA0)",
    "stock": "Available on request",
    "price": null,
    "image": images.eT200SPIM
  },
  {
    "id": "6es7137-6aa01-0ba0",
    "name": "CM 1500",
    "partNumber": "6ES7137-6AA01-0BA0",
    "category": "Communication",
    "shortDescription": "SIMATIC ET 200SP, CM PTP communication module for serial connection RS-422, RS-485 and RS-232, freeport, 3964 (R), USS, MODBUS RTU master, slave, max. 250 Kbit/s, suitable for BU type A0, pack quantity: 1 unit",
    "stock": "Available on request",
    "price": null,
    "image": images.cM1500
  },
  {
    "id": "6es7132-6bh01-0ba0",
    "name": "DO 1500",
    "partNumber": "6ES7132-6BH01-0BA0",
    "category": "I/O Modules",
    "shortDescription": "SIMATIC ET 200SP, Digital output module, DQ 16x 24V DC/0,5A Standard, Source output (PNP,P-switching) Packing unit: 1 piece, fits to BU-type A0, Colour Code CC00, substitute value output, module diagnostics for: short-circuit to L+ and ground, wire break, supply voltage",
    "stock": "Available on request",
    "price": null,
    "image": images.dO1500
  },
  {
    "id": "6es7131-6bh01-0ba0",
    "name": "DI 1500",
    "partNumber": "6ES7131-6BH01-0BA0",
    "category": "I/O Modules",
    "shortDescription": "SIMATIC ET 200SP, Digital input module, DI 16x 24V DC Standard, type 3 (IEC 61131), sink input, (PNP, P-reading), Packing unit: 1 Piece, fits to BU-type A0, Colour Code CC00, input delay time 0,05..20ms, diagnostics wire break, diagnostics supply voltage",
    "stock": "Available on request",
    "price": null,
    "image": images.dI1500
  },
  {
    "id": "6es7134-6gd01-0ba1",
    "name": "AI 1500",
    "partNumber": "6ES7134-6GD01-0BA1",
    "category": "I/O Modules",
    "shortDescription": "SIMATIC ET 200SP, ANALOG INPUT MODULE, AI 4XI 2-/4-WIRE STANDARD, PACKING UNIT: 1 PIECE, FITS TO BU-TYPE A0, A1, COLOR CODE CC03, MODULE DIAGNOSIS, 16BIT, +/-0,3%",
    "stock": "Available on request",
    "price": null,
    "image": images.aI1500
  },
  {
    "id": "6es7135-6hd00-0ba1",
    "name": "AO 1500",
    "partNumber": "6ES7135-6HD00-0BA1",
    "category": "I/O Modules",
    "shortDescription": "SIMATIC ET 200SP, ANALOG OUTPUT MODULE, AQ 4XU/I STANDARD, FITS TO BU-TYPE A0, A1, COLOR CODE CC00, MODULE DIAGNOSIS, 16BIT, +/-0,3%",
    "stock": "Available on request",
    "price": null,
    "image": images.aO1500
  },
  {
    "id": "6es7193-6bp00-0da0",
    "name": "BaseUnit [A0 White]",
    "partNumber": "6ES7193-6BP00-0DA0",
    "category": "Accessories",
    "shortDescription": "SIMATIC ET 200SP, BaseUnit BU15-P16+A0+2D, BU type A0, push-in terminals, without aux. terminals, new load group, WxH: 15x 117 mm",
    "stock": "Available on request",
    "price": null,
    "image": images.baseUnitA0White
  },
  {
    "id": "6es7193-6bp00-0ba0",
    "name": "BaseUnit [A0 Black]",
    "partNumber": "6ES7193-6BP00-0BA0",
    "category": "Accessories",
    "shortDescription": "SIMATIC ET 200SP, BaseUnit BU15-P16+A0+2B, BU type A0, Push-in terminals, without AUX terminals, bridged to the left, WxH: 15x 117 mm",
    "stock": "Available on request",
    "price": null,
    "image": images.baseUnitA0Black
  },
  {
    "id": "6es7193-6bp00-0da1",
    "name": "BaseUnit [A1 White]",
    "partNumber": "6ES7193-6BP00-0DA1",
    "category": "Accessories",
    "shortDescription": "Simatic ET 200SP, BASEUnit BU15-P16+A0+2D/T, BU-TYPE A1, PUSH-IN TERMINALS, W/O AUX-TERMINALS, NEW LOAD GROUP, WXH: 15MMX117mm, with TEMPERATURE MEASURING",
    "stock": "Available on request",
    "price": null,
    "image": images.baseUnitA1White
  },
  {
    "id": "6es7193-6bp00-0ba1",
    "name": "BaseUnit [A1 Black]",
    "partNumber": "6ES7193-6BP00-0BA1",
    "category": "Accessories",
    "shortDescription": "Simatic ET 200SP, BASEUnit BU15-P16+A0+2B/T, BU-TYPE A1, PUSH-IN TERMINALS, W/O AUX-TERMINALS, BRIDGED TO LEFT BU, WXH: 15MMX117mm, with TEMPERATUR MEASURING",
    "stock": "Available on request",
    "price": null,
    "image": images.baseUnitA1Black
  },
  {
    "id": "6es7214-1ag40-0xb0",
    "name": "CPU 1200",
    "partNumber": "6ES7214-1AG40-0XB0",
    "category": "CPUs & PLCs",
    "shortDescription": "SIMATIC S7-1200, CPU 1214C, compact CPU, DC/DC/DC, onboard I/O: 14 DI 24 V DC; 10 DO 24 V DC; 2 AI 0-10 V DC, power supply: DC 20.4-28.8 V DC, program/data memory 150 KB",
    "stock": "Available on request",
    "price": null,
    "image": images.cPU1200
  },
  {
    "id": "6es7-241-1ch32-0xb0",
    "name": "CM 1200",
    "partNumber": "6ES7241-1CH32-0XB0",
    "category": "Communication",
    "shortDescription": "SIMATIC S7-1200, Communication module CM 1241, RS422/485, 9-pole D-sub (socket) supports Freeport",
    "stock": "Available on request",
    "price": null,
    "image": images.cM1200
  },
  {
    "id": "6es7223-1bl32-0xb0",
    "name": "DI/O 1200",
    "partNumber": "6ES7223-1BL32-0XB0",
    "category": "I/O Modules",
    "shortDescription": "SIMATIC S7-1200, Digital I/O SM 1223, 16 DI/16 DO, 16 DI 24 V DC, Sink/Source, 16 DO, transistor 0.5 A",
    "stock": "Available on request",
    "price": null,
    "image": images.dIO1200
  },
  {
    "id": "6es7221-1bh32-0xb0",
    "name": "DI 1200",
    "partNumber": "6ES7221-1BH32-0XB0",
    "category": "I/O Modules",
    "shortDescription": "SIMATIC S7-1200, Digital input SM 1221, 16 DI, 24 V DC, Sink/Source",
    "stock": "Available on request",
    "price": null,
    "image": images.dI1200
  },
  {
    "id": "6es7222-1bh32-0xb0",
    "name": "DO 1200",
    "partNumber": "6ES7222-1BH32-0XB0",
    "category": "I/O Modules",
    "shortDescription": "SIMATIC S7-1200, Digital output SM 1222, 16 DO, 24 V DC, transistor 0.5 A",
    "stock": "Available on request",
    "price": null,
    "image": images.dO1200
  },
  {
    "id": "6es7232-4hd32-0xb0",
    "name": "AO 1200",
    "partNumber": "6ES7232-4HD32-0XB0",
    "category": "I/O Modules",
    "shortDescription": "SIMATIC S7-1200, Analog output, SM 1232, 4 AO, +/-10 V, 14-bit resolution, or 0-20 mA/4-20 mA, 13-bit resolution",
    "stock": "Available on request",
    "price": null,
    "image": images.aO1200
  },
  {
    "id": "6es7231-4hf32-0xb0",
    "name": "AI 1200",
    "partNumber": "6ES7231-4HF32-0XB0",
    "category": "I/O Modules",
    "shortDescription": "SIMATIC S7-1200, Analog input, SM 1231, 8 AI, +/-10 V, +/-5 V, +/-2.5 V, or 0-20 mA/4-20 mA, 12 bit+sign or (13 bit ADC)",
    "stock": "Available on request",
    "price": null,
    "image": images.aI1200
  },
  {
    "id": "6av2123-2mb03-0ax0",
    "name": "HMI",
    "partNumber": "6AV2123-2MB03-0AX0",
    "category": "HMI",
    "shortDescription": "SIMATIC HMI, KTP1200 Basic, Basic Panel, Key/touch operation, 12\" TFT display, 65536 colors, PROFINET interface, configurable from WinCC Basic V13/ STEP 7 Basic V13, contains open-source software, which is provided free of charge see enclosed CD",
    "stock": "Available on request",
    "price": null,
    "image": images.hMI
  },
  {
    "id": "6ep3334-7sb00-3ax0",
    "name": "PS [10 A]",
    "partNumber": "6EP3334-7SB00-3AX0",
    "category": "Power & Memory",
    "shortDescription": "SITOP PSU6200 24 V/10 A Stabilized power supply Input: 120 - 240 V AC, (110 - 240 V DC) Output: 24 V DC/ 10 A with diagnostics interface",
    "stock": "Available on request",
    "price": null,
    "image": images.pS10A
  },
  {
    "id": "6es7954-8ll03-0aa0",
    "name": "Memory Card 256MB",
    "partNumber": "6ES7954-8LL03-0AA0",
    "category": "Power & Memory",
    "shortDescription": "SIMATIC S7, MEMORY CARD FOR S7-1X00 CPU, 3,3 V FLASH, 256 MBYTE",
    "stock": "Available on request",
    "price": null,
    "image": images.memoryCard256MB
  },
  {
    "id": "6es7954-8le04-0aa0",
    "name": "Memory Card 12MB",
    "partNumber": "6ES7954-8LE04-0AA0",
    "category": "Power & Memory",
    "shortDescription": "SIMATIC S7, memory cards for S7-1x00 CPU/SINAMICS, 3, 3V Flash, 12 MB",
    "stock": "Available on request",
    "price": null,
    "image": images.memoryCard12MB6ES79548LE040AA0
  },
  {
    "id": "6es7954-8le03-0aa0",
    "name": "Memory Card 12MB",
    "partNumber": "6ES7954-8LE03-0AA0",
    "category": "Power & Memory",
    "shortDescription": "SIMATIC S7, MEMORY CARD FOR S7-1X00 CPU/SINAMICS, 3,3 V FLASH, 12 MBYTE",
    "stock": "Available on request",
    "price": null,
    "image": images.memoryCard12MB6ES79548LE030AA0
  },
  {
    "id": "6es7193-6ar00-0aa0",
    "name": "BusAdapter 1500",
    "partNumber": "6ES7193-6AR00-0AA0",
    "category": "Communication",
    "shortDescription": "SIMATIC ET 200SP, BUSADAPTER BA 2X RJ45, 2 RJ45 SOCKETS FOR PROFINET",
    "stock": "Available on request",
    "price": null,
    "image": images.busAdapter1500
  },
  {
    "id": "7mf1565-3cb00-1aa1",
    "name": "Pressure Transmitter",
    "partNumber": "7MF1565-3CB00-1AA1",
    "category": "Instrumentation",
    "shortDescription": "SITRANS P200 Transmitters for pressure and absolute pressure for general applications Non-linearity: 0,25 percent (typically) wetted parts material:ceramics, stainless steel plus sealing material; non-wetted parts material: stainless steel Measuring range for gauge: 0 to 16 bar, Overload- pressure 40 bar Output signal: 4 to 20 mA two-wire connection, power supply DC 7 to 33 V without explosion protection Electrical connection: plug to DIN EN 175301-803-A, threat for packed gland M16 (with connector) Process connection: G1/2 male to EN 837-1 (1/2 BSP male) (standard for metric pressure ranges mbar, bar) Sealing material between sensor and housing: Viton (FPM, Standard) Standard version",
    "stock": "Available on request",
    "price": null,
    "image": images.pressureTransmitter7MF15653CB001AA1
  },
  {
    "id": "7ml51101gd074af0-z",
    "name": "Level Transmitter",
    "partNumber": "7ML51101GD074AF0-Z",
    "category": "Instrumentation",
    "shortDescription": "SITRANS Probe LU240 ultrasonic level transmitter for level, volume and volume flow measurement of liquids, slurries and bulk materials, measuring range up to 12 m (40 ft), output 4 to 20 mA with HART",
    "stock": "Available on request",
    "price": null,
    "image": images.levelTransmitter
  },
  {
    "id": "6es7214-1ah50-0xb0",
    "name": "CPU 1200 G2 1214",
    "partNumber": "6ES7214-1AH50-0XB0",
    "category": "CPUs & PLCs",
    "shortDescription": "SIMATIC S7-1200 G2: compact CPU 1214C DC/DC/DC; power supply: DC 20.4-28.8 V DC; onboard I/O: 14x DI 24 V DC; 10 DO 24 V DC; memory: program 250 KB data: 750 KB, retentivity: 20 KB",
    "stock": "Available on request",
    "price": null,
    "image": images.cPU1200G21214
  },
  {
    "id": "6es7212-1ag50-0xb0",
    "name": "CPU 1200 G2 1212",
    "partNumber": "6ES7212-1AG50-0XB0",
    "category": "CPUs & PLCs",
    "shortDescription": "SIMATIC S7-1200 G2: compact CPU 1212C DC/DC/DC; power supply: DC 20.4-28.8 V DC; onboard I/O: 8x DI 24 V DC; 6x DO 24 V DC; memory: program 150 KB data: 500 KB, retentivity: 20 KB",
    "stock": "Available on request",
    "price": null,
    "image": images.cPU1200G21212
  },
  {
    "id": "6es7221-1bh50-0xb0",
    "name": "16 DI 1200 G2 SM",
    "partNumber": "6ES7221-1BH50-0XB0",
    "category": "I/O Modules",
    "shortDescription": "SIMATIC S7-1200 G2: SM 1221 digital input, 16 DI; inputs: 16x DI 24 V DC sink/source",
    "stock": "Available on request",
    "price": null,
    "image": images.assetDI1200G2SM
  },
  {
    "id": "6es7221-3bf50-0xb0",
    "name": "8 DI 1200 G2 SB",
    "partNumber": "6ES7221-3BF50-0XB0",
    "category": "I/O Modules",
    "shortDescription": "SIMATIC S7-1200 G2: SB 1221 digital input, 8 DI 100 kHz; inputs: 8x DI 24 V DC sink/source, 100 kHz",
    "stock": "Available on request",
    "price": null,
    "image": images.assetDI1200G2SB
  },
  {
    "id": "6es7222-5bh50-0xb0",
    "name": "16 DO 1200 G2 SM",
    "partNumber": "6ES7222-5BH50-0XB0",
    "category": "I/O Modules",
    "shortDescription": "SIMATIC S7-1200 G2: SM 1222 digital output, 16 DO; outputs: 16x DO, 24 V DC 0.5 A, sourcing transistor",
    "stock": "Available on request",
    "price": null,
    "image": images.assetDO1200G2SM
  },
  {
    "id": "6es7231-4hf50-0xb0",
    "name": "8 AI 1200 G2 SM",
    "partNumber": "6ES7231-4HF50-0XB0",
    "category": "I/O Modules",
    "shortDescription": "SIMATIC S7-1200 G2: SM 1231 analog input, 8 AI; inputs: 8x AI 14 bit ADC (+/-10 V, +/-5 V, +/-2.5 V or 0-20 mA/4-20 mA)",
    "stock": "Available on request",
    "price": null,
    "image": images.assetAI1200G2SM
  },
  {
    "id": "6es7231-4hd50-0xb0",
    "name": "4 AI 1200 G2 SB",
    "partNumber": "6ES7231-4HD50-0XB0",
    "category": "I/O Modules",
    "shortDescription": "SIMATIC S7-1200 G2: SB 1231 analog input, 4 AI; inputs: 4 x AI 14 bit ADC (+/-10 V, +/-5 V, +/-2.5 V or 0-20 mA/4-20 mA)",
    "stock": "Available on request",
    "price": null,
    "image": images.assetAI1200G2SB
  },
  {
    "id": "6es7232-4hd50-0xb0",
    "name": "4 AO 1200 G2 SB",
    "partNumber": "6ES7232-4HD50-0XB0",
    "category": "I/O Modules",
    "shortDescription": "SIMATIC S7-1200 G2: SB 1232 analog output, 4 AO, outputs: 4 x AQ 14 bit DAC (+/-10 V, 0-20 mA or 4-20 mA)",
    "stock": "Available on request",
    "price": null,
    "image": images.assetAO1200G2SB
  },
  {
    "id": "6es7241-1ca50-0xb0",
    "name": "CM BOARD 1200 G2",
    "partNumber": "6ES7241-1CA50-0XB0",
    "category": "Communication",
    "shortDescription": "SIMATIC S7-1200 G2: CB 1241 Communication Board, interface: RS485, with push-in terminal block",
    "stock": "Available on request",
    "price": null,
    "image": images.cMBOARD1200G2
  },
  {
    "id": "7me3570-1ja40-0fq1-z-s30",
    "name": "Ultrasonic flowmeter FST020",
    "partNumber": "7ME3570-1JA40-0FQ1-Z S30",
    "category": "Instrumentation",
    "shortDescription": "SITRANS FS220 clamp-on 1-path ultrasonic flow meter for volume measurement of liquids. For simple use in the areas of water and sewage, heating, ventilation and air conditioning technology. Ideal for retrofitting in water supply networks for leakage monitoring. Transmitter FST020: graphical display highlighted with push button, Modbus (RTU), Outputs (passive): Current, Relay, Pulse, complete with cable glands. Power supply: 100 - 240 V AC (50 / 60 Hz); FSS200 sensor pair: Universal size E2, for any pipe material, outer diameter range: 254 - 6096 mm (10 - 240\"), temperature -40°C - +121°C (-40°F to 250°F), with mounting frame kit for pipes up to 1200 mm (48\"). Sensor cables: Coax PVC, submersible, 10 m (32.8 ft), with F-connector. UL, ULc, CE, KC",
    "stock": "Available on request",
    "price": null,
    "image": images.ultrasonicFlowmeterFST020
  },
  {
    "id": "7mf1565-3cb00-5ea1",
    "name": "Pressure Transmitter",
    "partNumber": "7MF1565-3CB00-5EA1",
    "category": "Instrumentation",
    "shortDescription": "Pressure transmitter SITRANS P200 for pressure for low pressure applications. Characteristic curve deviation typ. 0.25 percent with free measuring range less than 0,5%. Material of wetted parts: stainless steel and sealing material. Material of non-wetted parts: stainless steel Measuring range for gauge: 0 to 16 bar, Overload pressure 40 bar Output signal: 4 to 20 mA two-wire connection, power supply DC 7 to 33 V without explosion protection Electrical connection: plug to DIN EN 175301-803-A, thread for packed gland 1/2\" - 14 NPT (with connector) Process connection: 1/4\"-18 NPT male (standard for pressure ranges psi) Sealing material between sensor and housing: Viton (FPM, Standard) Standard version",
    "stock": "Available on request",
    "price": null,
    "image": images.pressureTransmitter7MF15653CB005EA1
  }
]


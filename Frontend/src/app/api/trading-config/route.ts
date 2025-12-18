import { NextResponse } from 'next/server';
import { readFileSync } from 'fs';
import path from 'path';

export async function GET() {
  try {
    // Path to trading_config.json
    const configPath = path.join(
      process.cwd(),
      '..',
      'Backend',
      'Connection',
      'trading_config.json'
    );

    // Read config file
    const configContent = readFileSync(configPath, 'utf-8');
    const config = JSON.parse(configContent);

    return NextResponse.json({
      success: true,
      config
    });
  } catch (error) {
    console.error('Error reading trading config:', error);
    return NextResponse.json(
      { 
        success: false, 
        error: error instanceof Error ? error.message : 'Unknown error occurred' 
      },
      { status: 500 }
    );
  }
}


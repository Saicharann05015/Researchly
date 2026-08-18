const fs = require('fs');
const path = require('path');

const directory = 'c:/Users/chinn/OneDrive/Desktop/StartUp-Research/client/src';

// The mappings
const mappings = [
  { search: /\bbg-white\b(?! dark:bg-\[#111827\])/g, replace: 'bg-white dark:bg-[#111827]' },
  { search: /\bbg-gray-50\b(?! dark:bg-\[#0B0F14\])/g, replace: 'bg-gray-50 dark:bg-[#0B0F14]' },
  { search: /\btext-gray-900\b(?! dark:text-gray-100)/g, replace: 'text-gray-900 dark:text-gray-100' },
  { search: /\btext-gray-800\b(?! dark:text-gray-200)/g, replace: 'text-gray-800 dark:text-gray-200' },
  { search: /\btext-gray-700\b(?! dark:text-gray-300)/g, replace: 'text-gray-700 dark:text-gray-300' },
  { search: /\btext-gray-600\b(?! dark:text-gray-400)/g, replace: 'text-gray-600 dark:text-gray-400' },
  { search: /\btext-gray-500\b(?! dark:text-gray-400)/g, replace: 'text-gray-500 dark:text-gray-400' },
  { search: /\bborder-gray-100\b(?! dark:border-\[#273244\])/g, replace: 'border-gray-100 dark:border-[#273244]' },
  { search: /\bborder-gray-200\b(?! dark:border-\[#273244\])/g, replace: 'border-gray-200 dark:border-[#273244]' },
  { search: /\bborder-gray-300\b(?! dark:border-\[#273244\])/g, replace: 'border-gray-300 dark:border-[#273244]' }
];

function processDirectory(dir) {
  const files = fs.readdirSync(dir);
  
  for (const file of files) {
    const filePath = path.join(dir, file);
    const stat = fs.statSync(filePath);
    
    if (stat.isDirectory()) {
      processDirectory(filePath);
    } else if (filePath.endsWith('.jsx')) {
      let content = fs.readFileSync(filePath, 'utf8');
      let originalContent = content;
      
      for (const map of mappings) {
        content = content.replace(map.search, map.replace);
      }
      
      if (content !== originalContent) {
        fs.writeFileSync(filePath, content, 'utf8');
        console.log(`Updated: ${filePath}`);
      }
    }
  }
}

processDirectory(directory);
console.log('Done.');

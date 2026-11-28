import { randomInt } from 'node:crypto';

type DebugQuestion = { id: string; subject: string; text: string; options: string[]; correct: number; marks: number };
const categories = ['junior','secondary','senior','engineering'] as const;
const subjects = ['Syntax', 'Logic', 'Types', 'Data'];
function shuffle<T>(items: T[]): T[] {
    const result = [...items];
    for (let i = result.length - 1; i > 0; i--) {
        const j = randomInt(i + 1); [result[i], result[j]] = [result[j], result[i]];
    }
    return result;
}
export function debuggingQuestions(category: string): DebugQuestion[] {
    const categoryIndex = categories.indexOf(category as typeof categories[number]);
    if (categoryIndex < 0) throw new Error('Invalid category.');
    const questions: DebugQuestion[] = [];
    for (let i = 0; i < 30; i++) {
        const n = 2 + categoryIndex * 60 + i;
        const spec: Array<{code: string; goal: string; good: string; wrong: string[]}> = [
            {code:`number = ${n}\nif number > 0\n    print(number)`,goal:`print ${n}`,good:'Add a colon after the if condition.',wrong:['Remove the indentation before print.','Change > to <.','Remove the parentheses from print.']},
            {code:`value = "${n}"\nprint(value + 1)`,goal:`print ${n+1}`,good:'Convert value to int before adding 1.',wrong:['Convert 1 to a string before adding.','Replace + with * without conversion.','Remove the print parentheses.']},
            {code:`items = [${n}, ${n+1}, ${n+2}]\nprint(items[3])`,goal:`print ${n+2}`,good:'Use index 2.',wrong:['Use index 0.','Use index 1.','Use index 3.']},
            {code:`total = 0\nfor i in range(${n}):\n    total = i\nprint(total)`,goal:`print the sum of integers from 0 through ${n-1}`,good:'Replace total = i with total += i.',wrong:['Replace total = i with total -= i.','Move print inside the loop.','Replace range with str.']},
            {code:`def double(x):\n    x * 2\nprint(double(${n}))`,goal:`print ${n*2}`,good:'Replace x * 2 with return x * 2.',wrong:['Replace x * 2 with print(x).','Delete the function definition.','Call double with no arguments.']},
            {code:`x = ${n}\nif x = ${n}:\n    print("match")`,goal:'print match when the values are equal',good:'Replace = in the if condition with ==.',wrong:['Replace = in the if condition with !=.','Remove the colon.','Replace = in the if condition with +=.']},
            {code:`values = [${n}, ${n+1}]\nvalues.append[${n+2}]\nprint(values)`,goal:`add ${n+2} to the list`,good:`Replace append[${n+2}] with append(${n+2}).`,wrong:[`Replace append[${n+2}] with append{${n+2}}.`,`Replace append[${n+2}] with remove(${n+2}).`,'Delete the append line.']},
            {code:`count = ${n}\nwhile count > 0:\n    print(count)\n    count += 1`,goal:'count down to 1 and stop',good:'Replace count += 1 with count -= 1.',wrong:['Replace count > 0 with count >= 0 and keep incrementing.','Delete the print statement.','Replace count += 1 with count += 2.']},
            {code:`name = "${n}"\nprint("ID: " + int(name))`,goal:`print ID: ${n}`,good:'Remove int() around name.',wrong:['Convert "ID: " to int.','Replace + with -.', 'Remove the quotation marks around ID:.']},
            {code:`data = {"score": ${n}}\nprint(data["scores"])`,goal:`print ${n}`,good:'Use the key "score".',wrong:['Use the key "scores".','Use the key "total".','Use index 0.']},
            {code:`print(range(${n})[${n}])`,goal:`print ${n-1}`,good:`Use index ${n-1}.`,wrong:[`Use index ${n}.`,`Use index ${n+1}.`,'Use index -2.']},
            {code:`values = [${n}, ${n+1}]\nprint(len(values) + 1)`,goal:'print the number of items',good:'Remove + 1.',wrong:['Replace + 1 with + 2.','Replace len(values) with values[0].','Remove len() and print the list.']},
            {code:`value = ${n}\nprint(value / 0)`,goal:`print the numeric value ${n} without an exception`,good:'Replace the divisor 0 with 1.',wrong:['Multiply the divisor by 2.','Replace the divisor with 0.0.','Replace / with // while keeping 0.']},
            {code:`print("${n}" * 2)`,goal:`print ${n*2} as a number`,good:'Convert the string to int before multiplying.',wrong:['Convert 2 to a string.','Replace * with + without converting.','Remove the parentheses.']},
            {code:`def add(a, b):\n    return a + b\nprint(add(${n}))`,goal:`print ${n+1}`,good:'Pass 1 as the second argument.',wrong:['Remove return.','Call add with no arguments.','Pass three arguments.']},
            {code:`items = [${n}, ${n+1}]\nprint(items[-3])`,goal:`print ${n}`,good:'Use index 0.',wrong:['Use index 2.','Use index -3.','Use index -1.']},
            {code:`x = ${n}\nprint(x == ${n+1})`,goal:'print True by comparing x with its actual value',good:`Compare x with ${n}.`,wrong:[`Compare x with ${n+1}.`,`Compare x with ${n+2}.`,'Compare x with None.']},
            {code:`x = ${n}\nprint(x < ${n})`,goal:'print True when x is equal to the threshold',good:'Replace < with <=.',wrong:['Replace < with >.','Replace < with !=.','Replace < with >= and add 1 to the threshold.']},
            {code:`text = "${n}"\nprint(len(text + 1))`,goal:'print the length of the combined text and the digit 1',good:'Replace 1 with "1".',wrong:['Replace text with int(text).','Replace + with -.', 'Replace len with int.']},
            {code:`values = [${n}, ${n+1}]\nprint(values.pop)`,goal:`remove and print ${n+1}`,good:'Call values.pop() with parentheses.',wrong:['Use values.append without calling it.','Use values.pop without calling it.','Call values.pop(0).']},
            {code:`x = ${n}\nprint(x ** 0)`,goal:`print ${n*n}`,good:'Replace the exponent 0 with 2.',wrong:['Replace the exponent with 1.','Replace the exponent with -1.','Replace ** with // while keeping 0.']},
            {code:`values = [${n}, ${n+1}]\nprint(sum(values) - ${n})`,goal:`print ${2*n+1}`,good:`Remove the subtraction of ${n}.`,wrong:[`Subtract ${n+1} instead.`,`Multiply the sum by 0.`,`Print only values[0].`]},
            {code:`x = ${n}\nif x > 0:\nprint(x)`,goal:`print ${n}`,good:'Indent print(x) inside the if block.',wrong:['Remove the colon from if.','Remove the parentheses from print.','Change > to < without indenting.']},
            {code:`x = ${n}\nprint("x")`,goal:`print the value ${n}`,good:'Remove the quotation marks around x.',wrong:['Add another pair of quotation marks.','Print the string "value".','Remove the parentheses.']},
            {code:`x = [${n}, ${n+1}]\nx[2] = ${n+2}`,goal:`add ${n+2} as a new last item`,good:`Use x.append(${n+2}).`,wrong:[`Use x.remove(${n+2}).`,`Use x[2] = ${n+2}.`,'Use x.clear().']},
            {code:`x = ${n}\nprint(x + "1")`,goal:`print ${n+1} as a number`,good:'Replace "1" with 1.',wrong:['Convert x to a string before adding.','Replace + with *.', 'Replace x with None.']},
            {code:`x = ${n}\nprint(x // 0)`,goal:`print ${n} using integer division`,good:'Replace the divisor 0 with 1.',wrong:['Replace // with % and keep 0.','Replace 0 with 0.0.','Replace // with / and keep 0.']},
            {code:`values = [${n}, ${n+1}]\nprint(values[0] - values[0])`,goal:'print 1',good:'Subtract the first element from the second.',wrong:['Subtract the second element from the first.','Add both elements.','Subtract the first element from itself.']},
            {code:`text = "abc${n}"\nprint(text.upper)`,goal:'print the uppercase string',good:'Call text.upper().',wrong:['Use text.lower().','Use text.upper without parentheses.','Use len(text).']},
            {code:`value = ${n}\nprint(value != ${n})`,goal:'print True when value equals the number shown',good:'Replace != with ==.',wrong:['Replace != with <.','Replace != with >.','Keep != unchanged.']}
        ];
        const item = spec[i];
        const options = shuffle([{text:item.good, right:true},...item.wrong.map(text=>({text,right:false}))]);
        const subject = i < 8 ? subjects[0] : i < 16 ? subjects[1] : i < 23 ? subjects[2] : subjects[3];
        questions.push({ id: `${category}-${i+1}`, subject, text:`The program should ${item.goal}. Which single change fixes it?\n\n${item.code}`, options: options.map(x=>x.text), correct:options.findIndex(x=>x.right), marks:1 });
    }
    return shuffle(questions);
}

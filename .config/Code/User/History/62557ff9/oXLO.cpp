#include <iostream>
#include <string>
#include <vector>
#include <filesystem>
#include <cstdlib>
#include <algorithm>

using namespace std;
namespace fs = std::filesystem;

/*
Simple Test Runner for DSA Practice Problems

Usage:
./test_runner <pattern> <problem_number>

Examples:
./test_runner array 1          # Test array problem 1
./test_runner array all        # Test all array problems
./test_runner all              # Test all problems

This will compile and run your practice solutions with the provided test cases.
*/

class TestRunner {
private:
    string basePath = "practice/";

    bool compileAndRun(const string& filePath) {
        cout << "\n" << string(50, '=') << endl;
        cout << "Testing: " << filePath << endl;
        cout << string(50, '=') << endl;

        // Extract filename without extension for executable
        string filename = fs::path(filePath).stem();
        string execName = "temp_" + filename;

        // Compile command
        string compileCmd = "gcc -std=c++17 -lstdc++ -o " + execName + " " + filePath;
        cout << "Compiling: " << compileCmd << endl;

        int compileResult = system(compileCmd.c_str());
        if (compileResult != 0) {
            cout << "❌ Compilation failed!" << endl;
            return false;
        }

        cout << "✅ Compilation successful!" << endl;
        cout << "\nRunning tests:" << endl;
        cout << string(30, '-') << endl;

        // Run the executable
        string runCmd = "./" + execName;
        int runResult = system(runCmd.c_str());

        // Clean up executable
        string cleanCmd = "rm -f " + execName;
        system(cleanCmd.c_str());

        if (runResult == 0) {
            cout << string(30, '-') << endl;
            cout << "✅ All tests completed!" << endl;
            return true;
        } else {
            cout << "❌ Runtime error or test failure!" << endl;
            return false;
        }
    }

    vector<string> getPatternProblems(const string& pattern) {
        vector<string> problems;
        string patternPath = basePath + pattern;

        if (!fs::exists(patternPath)) {
            cout << "Pattern directory not found: " << patternPath << endl;
            return problems;
        }

        for (const auto& entry : fs::directory_iterator(patternPath)) {
            if (entry.is_regular_file() && entry.path().extension() == ".cpp") {
                problems.push_back(entry.path().string());
            }
        }

        sort(problems.begin(), problems.end());
        return problems;
    }

    vector<string> getAllPatterns() {
        vector<string> patterns;

        if (!fs::exists(basePath)) {
            cout << "Practice directory not found: " << basePath << endl;
            return patterns;
        }

        for (const auto& entry : fs::directory_iterator(basePath)) {
            if (entry.is_directory()) {
                string patternName = entry.path().filename().string();
                patterns.push_back(patternName);
            }
        }

        sort(patterns.begin(), patterns.end());
        return patterns;
    }

public:
    void runSingleProblem(const string& pattern, int problemNum) {
        string paddedNum = (problemNum < 10) ? "0" + to_string(problemNum) : to_string(problemNum);
        string patternPath = basePath + pattern;

        // Find the problem file
        string problemFile = "";
        for (const auto& entry : fs::directory_iterator(patternPath)) {
            if (entry.is_regular_file() && entry.path().extension() == ".cpp") {
                string filename = entry.path().filename().string();
                if (filename.substr(0, 2) == paddedNum) {
                    problemFile = entry.path().string();
                    break;
                }
            }
        }

        if (problemFile.empty()) {
            cout << "Problem " << problemNum << " not found in pattern " << pattern << endl;
            return;
        }

        compileAndRun(problemFile);
    }

    void runPatternProblems(const string& pattern) {
        vector<string> problems = getPatternProblems(pattern);

        if (problems.empty()) {
            cout << "No problems found for pattern: " << pattern << endl;
            return;
        }

        cout << "Found " << problems.size() << " problems for pattern: " << pattern << endl;

        int passed = 0, total = problems.size();

        for (const string& problem : problems) {
            if (compileAndRun(problem)) {
                passed++;
            }
        }

        cout << "\n" << string(60, '=') << endl;
        cout << "SUMMARY for " << pattern << ": " << passed << "/" << total << " problems passed" << endl;
        cout << string(60, '=') << endl;
    }

    void runAllProblems() {
        vector<string> patterns = getAllPatterns();

        if (patterns.empty()) {
            cout << "No patterns found in practice directory" << endl;
            return;
        }

        cout << "Found patterns: ";
        for (const string& pattern : patterns) {
            cout << pattern << " ";
        }
        cout << endl << endl;

        int totalPassed = 0, totalProblems = 0;

        for (const string& pattern : patterns) {
            vector<string> problems = getPatternProblems(pattern);
            totalProblems += problems.size();

            cout << "\n" << string(60, '=') << endl;
            cout << "TESTING PATTERN: " << pattern << endl;
            cout << string(60, '=') << endl;

            int patternPassed = 0;
            for (const string& problem : problems) {
                if (compileAndRun(problem)) {
                    patternPassed++;
                }
            }

            totalPassed += patternPassed;
            cout << "\nPattern " << pattern << ": " << patternPassed << "/" << problems.size() << " passed" << endl;
        }

        cout << "\n" << string(60, '=') << endl;
        cout << "FINAL SUMMARY: " << totalPassed << "/" << totalProblems << " problems passed" << endl;
        cout << string(60, '=') << endl;
    }

    void showUsage() {
        cout << "DSA Practice Test Runner" << endl;
        cout << "Usage:" << endl;
        cout << "  ./test_runner <pattern> <problem_number>  # Test specific problem" << endl;
        cout << "  ./test_runner <pattern> all              # Test all problems in pattern" << endl;
        cout << "  ./test_runner all                        # Test all problems" << endl;
        cout << "\nExamples:" << endl;
        cout << "  ./test_runner 01-array 1                 # Test array problem 1" << endl;
        cout << "  ./test_runner 01-array all               # Test all array problems" << endl;
        cout << "  ./test_runner all                        # Test everything" << endl;
        cout << "\nAvailable patterns:" << endl;

        vector<string> patterns = getAllPatterns();
        for (const string& pattern : patterns) {
            cout << "  " << pattern << endl;
        }
    }
};

int main(int argc, char* argv[]) {
    TestRunner runner;

    if (argc < 2) {
        runner.showUsage();
        return 1;
    }

    string arg1 = argv[1];

    if (arg1 == "all") {
        runner.runAllProblems();
    } else if (argc == 2) {
        runner.showUsage();
        return 1;
    } else {
        string pattern = arg1;
        string arg2 = argv[2];

        if (arg2 == "all") {
            runner.runPatternProblems(pattern);
        } else {
            try {
                int problemNum = stoi(arg2);
                runner.runSingleProblem(pattern, problemNum);
            } catch (const exception& e) {
                cout << "Invalid problem number: " << arg2 << endl;
                runner.showUsage();
                return 1;
            }
        }
    }

    return 0;
}

/*
Compilation:
gcc -std=c++17 -lstdc++ -o test_runner test_runner.cpp

This test runner will:
1. Compile your practice solutions
2. Run them with the provided test cases
3. Show results and summary
4. Clean up temporary files

Make sure you have implemented the required functions in your practice files!
*/

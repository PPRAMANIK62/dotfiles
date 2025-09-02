package main

import (
	"fmt"
	"time"
)

func printNumbers(numbers int) {
	for i := 0; i < numbers; i++ {
		fmt.Println("Number:", i)
		time.Sleep(300 * time.Millisecond)
	}
}

func main() {
	go printNumbers(3)
	fmt.Println("")
}
